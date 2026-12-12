#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=launch-scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

MODE=""
BUILD=true
FOLLOW_LOGS=false

usage() {
  cat <<'USAGE'
Usage: ./launch-scripts/start-backend.sh [--docker | --dev] [OPTIONS]

Start the airpx PhotoCloud backend (PostgreSQL + Quarkus REST API).

Modes:
  --docker                 Start PostgreSQL and backend containers via Docker Compose (default non-interactive)
  --dev                    Start Quarkus locally with './mvnw quarkus:dev' (uses Dev Services PostgreSQL)

Startup variable options:
  --env-file PATH          Use a custom backend .env file (default: backend/.env)
  --port, --backend-port N Override backend API port (Docker APP_PORT / Quarkus HTTP port)
  --cors-origins LIST      Override allowed CORS origins (comma-separated)
  --bootstrap-user USER    Override AUTH_BOOTSTRAP_USERNAME on startup
  --bootstrap-email EMAIL  Override AUTH_BOOTSTRAP_EMAIL on startup
                           (set AUTH_BOOTSTRAP_PASSWORD via env var or backend/.env to avoid shell history)

Other options:
  --no-build               Skip rebuilding the Docker image (Docker mode only)
  --logs                   Follow backend container logs after startup (Docker mode only)
  -h, --help               Show this help message
USAGE
}

while (($#)); do
  case "$1" in
    --docker) MODE="docker"; shift ;;
    --dev) MODE="dev"; shift ;;
    --env-file)
      (($# >= 2)) || { err "Option --env-file requires a file path."; usage >&2; exit 2; }
      AIRPX_ENV_FILE="$2"
      shift 2
      ;;
    --env-file=*) AIRPX_ENV_FILE="${1#*=}"; shift ;;
    --port|--backend-port)
      (($# >= 2)) || { err "Option $1 requires a port number."; usage >&2; exit 2; }
      validate_port "$2" "backend port"
      AIRPX_BACKEND_PORT_OVERRIDE="$2"
      shift 2
      ;;
    --port=*|--backend-port=*)
      validate_port "${1#*=}" "backend port"
      AIRPX_BACKEND_PORT_OVERRIDE="${1#*=}"
      shift
      ;;
    --cors-origins)
      (($# >= 2)) || { err "Option --cors-origins requires a value."; usage >&2; exit 2; }
      AIRPX_CORS_ORIGINS_OVERRIDE="$2"
      shift 2
      ;;
    --cors-origins=*) AIRPX_CORS_ORIGINS_OVERRIDE="${1#*=}"; shift ;;
    --bootstrap-user)
      (($# >= 2)) || { err "Option --bootstrap-user requires a value."; usage >&2; exit 2; }
      AIRPX_BOOTSTRAP_USER="$2"
      shift 2
      ;;
    --bootstrap-user=*) AIRPX_BOOTSTRAP_USER="${1#*=}"; shift ;;
    --bootstrap-email)
      (($# >= 2)) || { err "Option --bootstrap-email requires a value."; usage >&2; exit 2; }
      AIRPX_BOOTSTRAP_EMAIL="$2"
      shift 2
      ;;
    --bootstrap-email=*) AIRPX_BOOTSTRAP_EMAIL="${1#*=}"; shift ;;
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
    MODE="docker"
    return 0
  fi

  printf '%sSelect backend startup mode:%s\n' "$_CLR_BOLD" "$_CLR_RESET"
  printf '  1) Docker Compose (PostgreSQL + Quarkus container)\n'
  printf '  2) Local Dev Mode (./mvnw quarkus:dev + Dev Services)\n'
  printf 'Choice [1-2] (default 1): '
  local choice
  read -r choice || choice="1"
  case "${choice:-1}" in
    1) MODE="docker" ;;
    2) MODE="dev" ;;
    *) die "Invalid selection: $choice" ;;
  esac
}

run_backend_docker_once() {
  local app_port="$1"
  local api_url="http://127.0.0.1:${app_port}/api"

  local up_args=(up -d)
  if [[ "$BUILD" == true ]]; then
    up_args+=(--build)
  fi
  up_args+=(db app)

  info "Starting backend stack (db + app) with Docker Compose..."
  if ! compose_cmd "${up_args[@]}"; then
    return 1
  fi

  _backend_api_ready() {
    api_health_ok "$api_url"
  }
  _backend_alive() {
    local status
    status="$(container_health app)"
    [[ "$status" != "exited" && "$status" != "dead" && "$status" != "unhealthy" && "$status" != "restarting" ]]
  }

  wait_for_service "backend API ($api_url)" _backend_api_ready 120 _backend_alive
}

start_backend_docker() {
  check_docker_ready
  check_backend_env
  require_cmd curl "Install curl for startup health checks."

  local app_port
  app_port="$(get_app_port)"
  local api_url="http://127.0.0.1:${app_port}/api"

  if ! run_backend_docker_once "$app_port"; then
    if offer_flyway_recovery; then
      BUILD=false
      if ! run_backend_docker_once "$app_port"; then
        show_compose_logs app db
        die "Backend still failed to become healthy after volume reset."
      fi
    else
      show_compose_logs app db
      die "Backend failed to become healthy. Inspect the logs above."
    fi
  fi

  ok "Backend is running at $api_url"
  if [[ "$FOLLOW_LOGS" == true ]]; then
    exec docker compose --env-file "$AIRPX_ENV_FILE" -f "$AIRPX_COMPOSE_FILE" logs -f app
  fi
}

start_backend_dev() {
  check_java_ready
  check_docker_ready

  if [[ ! -x "$AIRPX_BACKEND_DIR/mvnw" ]]; then
    die "Maven wrapper is missing or not executable: $AIRPX_BACKEND_DIR/mvnw"
  fi

  local dev_port
  dev_port="$(get_dev_backend_port)"

  if local_api_health_ok "$dev_port" 2; then
    ok "Backend API is already running and healthy at http://localhost:${dev_port}/api."
    info "Stop it first with ./launch-scripts/stop.sh if you want to restart it in local dev mode."
    exit 0
  fi

  ensure_port_free "$dev_port" "Quarkus dev backend"

  build_quarkus_dev_args
  info "Starting Quarkus backend in local dev mode (http://localhost:${dev_port}/api)..."
  info "Quarkus Dev Services will start an ephemeral PostgreSQL container automatically."
  info "Press Ctrl+C to stop."

  cd "$AIRPX_BACKEND_DIR"
  local rc=0
  ./mvnw quarkus:dev ${QUARKUS_DEV_ARGS[@]+"${QUARKUS_DEV_ARGS[@]}"} || rc=$?
  if ((rc == 0 || rc == 130 || rc == 143)); then
    info "Quarkus dev backend stopped."
    return 0
  fi
  die "Quarkus dev backend exited with error code $rc."
}

select_mode_if_needed
case "$MODE" in
  docker) start_backend_docker ;;
  dev) start_backend_dev ;;
  *) die "Unsupported mode: $MODE" ;;
esac
