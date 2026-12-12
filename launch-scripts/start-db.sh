#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=launch-scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

FOLLOW_LOGS=false

usage() {
  cat <<'USAGE'
Usage: ./launch-scripts/start-db.sh [--env-file PATH] [--logs] [-h|--help]

Start only the PostgreSQL database container via Docker Compose.

Options:
  --env-file PATH  Use a custom backend .env file (default: backend/.env)
  --logs           Follow PostgreSQL container logs after startup
  -h, --help       Show this help message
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
    --logs) FOLLOW_LOGS=true; shift ;;
    -h|--help) usage; exit 0 ;;
    *)
      err "Unknown option: $1"
      usage >&2
      exit 2
      ;;
  esac
done

check_docker_ready
check_backend_env

if [[ "$(container_health db)" == "healthy" ]]; then
  ok "PostgreSQL database (postgres-db) is already running and healthy."
  if [[ "$FOLLOW_LOGS" == true ]]; then
    exec docker compose --env-file "$AIRPX_ENV_FILE" -f "$AIRPX_COMPOSE_FILE" logs -f db
  fi
  exit 0
fi

info "Starting PostgreSQL database container (db) via Docker Compose..."
if ! compose_cmd up -d db; then
  show_compose_logs db
  die "Docker Compose failed to start the PostgreSQL database."
fi

_db_healthy() {
  [[ "$(container_health db)" == "healthy" ]]
}

_db_alive() {
  local status
  status="$(container_health db)"
  [[ "$status" != "exited" && "$status" != "dead" && "$status" != "unhealthy" && "$status" != "restarting" ]]
}

if ! wait_for_service "PostgreSQL database (db)" _db_healthy 60 _db_alive; then
  show_compose_logs db
  die "PostgreSQL database failed to become healthy. Inspect the logs above."
fi

ok "PostgreSQL database (postgres-db) is running and healthy."
info "Postgres is kept internal to the Docker network (no host port published)."

if [[ "$FOLLOW_LOGS" == true ]]; then
  exec docker compose --env-file "$AIRPX_ENV_FILE" -f "$AIRPX_COMPOSE_FILE" logs -f db
fi
