#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=launch-scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

REMOVE_VOLUMES=false

usage() {
  cat <<'USAGE'
Usage: ./launch-scripts/stop.sh [--env-file PATH] [--volumes] [-h|--help]

Stop running airpx PhotoCloud services (Docker Compose containers and any
background local dev processes started by launch-demo.sh).

Options:
  --env-file PATH  Use a custom backend .env file (default: backend/.env)
  --volumes        Also remove Docker volumes (WARNING: deletes Postgres DB and uploaded photos!)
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
    --volumes) REMOVE_VOLUMES=true; shift ;;
    -h|--help) usage; exit 0 ;;
    *)
      err "Unknown option: $1"
      usage >&2
      exit 2
      ;;
  esac
done

stopped_anything=false

if stop_tracked_dev_process "frontend"; then
  stopped_anything=true
fi
if stop_tracked_dev_process "backend"; then
  stopped_anything=true
fi

if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  if [[ -f "$AIRPX_ENV_FILE" ]]; then
    down_args=(down)
    if [[ "$REMOVE_VOLUMES" == true ]]; then
      warn "Removing Docker volumes (--volumes): database and stored photos will be deleted."
      down_args+=(-v)
    fi
    info "Stopping Docker Compose stack..."
    if compose_cmd "${down_args[@]}"; then
      ok "Docker Compose stack stopped."
      stopped_anything=true
    else
      die "Failed to stop Docker Compose stack."
    fi
  else
    warn "backend/.env not found; skipping Docker Compose shutdown."
  fi
else
  warn "Docker daemon unavailable; skipping Docker Compose shutdown."
fi

if [[ "$stopped_anything" == false ]]; then
  info "No tracked airpx PhotoCloud services were running."
fi
