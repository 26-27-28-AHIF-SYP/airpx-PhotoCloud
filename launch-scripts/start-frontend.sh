#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=launch-scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

MODE=""
BUILD=true
FORCE_INSTALL=false
FOLLOW_LOGS=false

usage() {
  cat <<'USAGE'
Usage: ./launch-scripts/start-frontend.sh [--dev | --docker] [--install] [--no-build] [--logs] [-h|--help]

Start the airpx PhotoCloud web frontend (React/Vite).

Modes:
  --dev       Start the local Vite dev server on http://localhost:5173 (default non-interactive)
  --docker    Start the Nginx web container (and backend dependencies) via Docker Compose on http://127.0.0.1:8081

Options:
  --install   Force running 'npm ci' before starting Vite (dev mode only)
  --no-build  Skip rebuilding the Docker image (Docker mode only)
  --logs      Follow web container logs after startup (Docker mode only)
  -h, --help  Show this help message
USAGE
}

while (($#)); do
  case "$1" in
    --dev) MODE="dev"; shift ;;
    --docker) MODE="docker"; shift ;;
    --install) FORCE_INSTALL=true; shift ;;
    --no-build) BUILD=false; shift ;;
    --logs) FOLLOW_LOGS=true; shift ;;
    -h|--help) usage; exit 0 ;;
    *)
      err "Unknown option: $1"
      usage >&2
      exit 2
      ;;
  esac
done

select_mode_if_needed() {
  if [[ -n "$MODE" ]]; then
    return 0
  fi

  if ! is_interactive; then
    MODE="dev"
    return 0
  fi

  printf '%sSelect frontend startup mode:%s\n' "$_CLR_BOLD" "$_CLR_RESET"
  printf '  1) Local Dev Mode (Vite dev server on http://localhost:%s)\n' "$AIRPX_DEV_WEB_PORT"
  printf '  2) Docker Compose (Nginx container on http://127.0.0.1:%s)\n' "$AIRPX_WEB_PORT"
  printf 'Choice [1-2] (default 1): '
  local choice
  read -r choice || choice="1"
  case "${choice:-1}" in
    1) MODE="dev" ;;
    2) MODE="docker" ;;
    *) die "Invalid selection: $choice" ;;
  esac
}

start_frontend_dev() {
  check_node_ready

  if [[ ! -f "$AIRPX_WEBAPP_DIR/package.json" ]]; then
    die "Webapp package.json not found at $AIRPX_WEBAPP_DIR/package.json"
  fi

  if local_http_ok "$AIRPX_DEV_WEB_PORT" "" 2; then
    ok "Vite dev server is already running at http://localhost:${AIRPX_DEV_WEB_PORT}."
    exit 0
  fi

  cd "$AIRPX_WEBAPP_DIR"

  if [[ "$FORCE_INSTALL" == true || ! -d "$AIRPX_WEBAPP_DIR/node_modules" ]]; then
    info "Installing webapp dependencies with 'npm ci'..."
    if ! npm ci; then
      die "Failed to install webapp dependencies with 'npm ci'."
    fi
    ok "Webapp dependencies installed."
  fi

  ensure_port_free "$AIRPX_DEV_WEB_PORT" "Vite dev server"

  if ! local_api_health_ok 8080 2; then
    warn "Backend API is not responding at http://localhost:8080/api."
    warn "Vite proxies /api requests there — start the backend with ./launch-scripts/start-backend.sh if login/photos are needed."
  fi

  info "Starting Vite dev server at http://localhost:${AIRPX_DEV_WEB_PORT}..."
  info "Press Ctrl+C to stop."
  local rc=0
  npm run dev -- --port "$AIRPX_DEV_WEB_PORT" || rc=$?
  if ((rc == 0 || rc == 130 || rc == 143)); then
    info "Vite dev server stopped."
    return 0
  fi
  die "Vite dev server exited with error code $rc."
}

run_frontend_docker_once() {
  local web_url="http://127.0.0.1:${AIRPX_WEB_PORT}"
  local web_api_url="${web_url}/api"
  local up_args=(up -d)
  if [[ "$BUILD" == true ]]; then
    up_args+=(--build)
  fi
  up_args+=(web)

  info "Starting web frontend container (and its backend dependencies) via Docker Compose..."
  if ! compose_cmd "${up_args[@]}"; then
    return 1
  fi

  _web_ready() {
    http_ok "$web_url" && api_health_ok "$web_api_url"
  }
  _web_alive() {
    local status
    status="$(container_health web)"
    [[ "$status" != "exited" && "$status" != "dead" && "$status" != "restarting" ]]
  }

  wait_for_service "web frontend ($web_url)" _web_ready 60 _web_alive
}

start_frontend_docker() {
  check_docker_ready
  check_backend_env
  require_cmd curl "Install curl for startup health checks."

  local web_url="http://127.0.0.1:${AIRPX_WEB_PORT}"
  if ! run_frontend_docker_once; then
    if offer_flyway_recovery; then
      BUILD=false
      if ! run_frontend_docker_once; then
        show_compose_logs web app db
        die "Web frontend still failed to start after volume reset."
      fi
    else
      show_compose_logs web app db
      die "Web frontend failed to respond at $web_url."
    fi
  fi

  ok "Web frontend is running at $web_url"
  if [[ "$FOLLOW_LOGS" == true ]]; then
    exec docker compose --env-file "$AIRPX_ENV_FILE" -f "$AIRPX_COMPOSE_FILE" logs -f web
  fi
}

select_mode_if_needed
case "$MODE" in
  dev) start_frontend_dev ;;
  docker) start_frontend_docker ;;
  *) die "Unsupported mode: $MODE" ;;
esac
