#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=launch-scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

usage() {
  cat <<'USAGE'
Usage: ./launch-scripts/status.sh [OPTIONS]

Check the health and running status of airpx PhotoCloud components
(Docker Compose stack and/or local dev servers).

Options:
  --env-file PATH       Use a custom backend .env file (default: backend/.env)
  --backend-port PORT   Override backend API port to check
  --frontend-port PORT  Override Vite dev port to check (default: 5173)
  -h, --help            Show this help message
USAGE
}

while (($#)); do
  case "$1" in
    --env-file)
      (($# >= 2)) || { err "Option --env-file requires a file path."; usage >&2; exit 2; }
      AIRPX_ENV_FILE="$2"
      shift 2
      ;;
    --env-file=*) AIRPX_ENV_FILE="${1#*=}"; shift ;;
    --backend-port)
      (($# >= 2)) || { err "Option --backend-port requires a port number."; usage >&2; exit 2; }
      validate_port "$2" "backend port"
      AIRPX_BACKEND_PORT_OVERRIDE="$2"
      shift 2
      ;;
    --backend-port=*)
      validate_port "${1#*=}" "backend port"
      AIRPX_BACKEND_PORT_OVERRIDE="${1#*=}"
      shift
      ;;
    --frontend-port)
      (($# >= 2)) || { err "Option --frontend-port requires a port number."; usage >&2; exit 2; }
      validate_port "$2" "frontend port"
      AIRPX_DEV_WEB_PORT="$2"
      shift 2
      ;;
    --frontend-port=*)
      validate_port "${1#*=}" "frontend port"
      AIRPX_DEV_WEB_PORT="${1#*=}"
      shift
      ;;
    -h|--help) usage; exit 0 ;;
    *)
      err "Unknown option: $1"
      usage >&2
      exit 2
      ;;
  esac
done

app_port="$(get_app_port)"
docker_stack_ok=false
dev_stack_ok=false
backend_up=false
web_docker_up=false
web_dev_up=false
app_crashing=false

printf '%sairpx PhotoCloud Status%s\n' "$_CLR_BOLD" "$_CLR_RESET"

if docker_available_fast; then
  info "Docker Compose containers:"
  for svc in db app web; do
    state="$(container_health "$svc")"
    case "$state" in
      healthy|running)
        ok "  $(printf '%-6s %s' "$svc:" "$state")"
        ;;
      restarting|unhealthy|exited|dead)
        err "  $(printf '%-6s %s' "$svc:" "$state")"
        if [[ "$svc" == "app" ]]; then
          app_crashing=true
        fi
        ;;
      *)
        warn "  $(printf '%-6s %s' "$svc:" "$state")"
        ;;
    esac
  done
else
  warn "Skipping Docker container check (Docker daemon unavailable or backend/.env missing)."
fi

info "Endpoint checks:"
if local_api_health_ok "$app_port" 2; then
  ok "  Backend API:     http://localhost:${app_port}/api (up)"
  backend_up=true
elif [[ "$app_port" != "8080" ]] && local_api_health_ok 8080 2; then
  ok "  Backend API:     http://localhost:8080/api (up, local dev)"
  backend_up=true
else
  warn "  Backend API:     http://localhost:${app_port}/api (unreachable)"
fi

if local_http_ok "$AIRPX_WEB_PORT" "" 2 && local_api_health_ok "$AIRPX_WEB_PORT" 2; then
  ok "  Web (Docker):    http://127.0.0.1:${AIRPX_WEB_PORT} (up, /api proxy healthy)"
  web_docker_up=true
else
  warn "  Web (Docker):    http://127.0.0.1:${AIRPX_WEB_PORT} (unreachable)"
fi

if local_http_ok "$AIRPX_DEV_WEB_PORT" "" 2; then
  ok "  Web (Vite dev):  http://localhost:${AIRPX_DEV_WEB_PORT} (up)"
  web_dev_up=true
else
  warn "  Web (Vite dev):  http://localhost:${AIRPX_DEV_WEB_PORT} (not running)"
fi

if [[ "$app_crashing" == true ]]; then
  app_logs="$(compose_cmd logs --tail=40 --no-color app 2>&1 || true)"
  if logs_have_flyway_mismatch "$app_logs"; then
    warn "Detected Flyway migration mismatch in quarkus-app."
    warn "Run './launch-scripts/stop.sh --volumes' to reset local demo volumes, then start again."
  else
    warn "Inspect quarkus-app failure logs with: docker logs --tail=40 quarkus-app"
  fi
fi

if [[ "$backend_up" == true && "$web_docker_up" == true ]]; then
  docker_stack_ok=true
fi
if [[ "$backend_up" == true && "$web_dev_up" == true ]]; then
  dev_stack_ok=true
fi

if [[ "$docker_stack_ok" == true || "$dev_stack_ok" == true ]]; then
  ok "airpx PhotoCloud is running and healthy."
  exit 0
fi

err "airpx PhotoCloud is not fully running. Start it with ./launch-demo.sh"
exit 1
