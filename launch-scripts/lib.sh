#!/usr/bin/env bash
# Shared helper library for airpx PhotoCloud launch scripts.
# Sourced by launch-demo.sh and launch-scripts/*.sh.

if [[ -n "${AIRPX_LIB_LOADED:-}" ]]; then
  return 0
fi
AIRPX_LIB_LOADED=1

AIRPX_LIB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
AIRPX_REPO_ROOT="$(cd "$AIRPX_LIB_DIR/.." && pwd -P)"
AIRPX_BACKEND_DIR="$AIRPX_REPO_ROOT/backend"
AIRPX_WEBAPP_DIR="$AIRPX_REPO_ROOT/webapp"
AIRPX_ENV_FILE="${AIRPX_ENV_FILE:-$AIRPX_BACKEND_DIR/.env}"
AIRPX_ENV_EXAMPLE="$AIRPX_BACKEND_DIR/.env.example"
AIRPX_COMPOSE_FILE="$AIRPX_BACKEND_DIR/docker-compose.yml"
AIRPX_WEB_PORT="8081"
AIRPX_DEV_WEB_PORT="${AIRPX_DEV_WEB_PORT:-${VITE_PORT:-5173}}"
AIRPX_BACKEND_PORT_OVERRIDE="${AIRPX_BACKEND_PORT_OVERRIDE:-}"
AIRPX_API_BASE_URL="${AIRPX_API_BASE_URL:-${VITE_API_BASE_URL:-}}"
AIRPX_CORS_ORIGINS_OVERRIDE="${AIRPX_CORS_ORIGINS_OVERRIDE:-}"
AIRPX_BOOTSTRAP_USER="${AIRPX_BOOTSTRAP_USER:-}"
AIRPX_BOOTSTRAP_EMAIL="${AIRPX_BOOTSTRAP_EMAIL:-}"
AIRPX_BOOTSTRAP_PASSWORD="${AIRPX_BOOTSTRAP_PASSWORD:-}"
_AIRPX_TMP_BASE="${TMPDIR:-/tmp}"
_AIRPX_TMP_BASE="${_AIRPX_TMP_BASE%/}"
AIRPX_RUN_DIR="${_AIRPX_TMP_BASE}/airpx-photocloud-$(id -u)"

if [[ -t 1 && -z "${NO_COLOR:-}" && "${TERM:-}" != "dumb" ]]; then
  _CLR_RESET=$'\033[0m'
  _CLR_BLUE=$'\033[1;34m'
  _CLR_CYAN=$'\033[1;36m'
  _CLR_GREEN=$'\033[1;32m'
  _CLR_YELLOW=$'\033[1;33m'
  _CLR_RED=$'\033[1;31m'
  _CLR_DIM=$'\033[2m'
  _CLR_BOLD=$'\033[1m'
  _CLR_REV=$'\033[7m'
else
  _CLR_RESET=""
  _CLR_BLUE=""
  _CLR_CYAN=""
  _CLR_GREEN=""
  _CLR_YELLOW=""
  _CLR_RED=""
  _CLR_DIM=""
  _CLR_BOLD=""
  _CLR_REV=""
fi

info() {
  printf '%s[INFO]%s %s\n' "$_CLR_BLUE" "$_CLR_RESET" "$*"
}

ok() {
  printf '%s[OK]%s   %s\n' "$_CLR_GREEN" "$_CLR_RESET" "$*"
}

warn() {
  printf '%s[WARN]%s %s\n' "$_CLR_YELLOW" "$_CLR_RESET" "$*" >&2
}

err() {
  printf '%s[FAIL]%s %s\n' "$_CLR_RED" "$_CLR_RESET" "$*" >&2
}

die() {
  err "$@"
  exit 1
}

is_interactive() {
  [[ -t 0 && -t 1 ]]
}

confirm_prompt() {
  local prompt="$1"
  local default_ans="${2:-N}"
  local reply=""

  if ! is_interactive; then
    return 1
  fi

  if [[ "$default_ans" == "Y" || "$default_ans" == "y" ]]; then
    printf '%s [Y/n]: ' "$prompt"
    read -r reply || reply=""
    case "${reply:-Y}" in
      y|Y|yes|YES) return 0 ;;
      *) return 1 ;;
    esac
  else
    printf '%s [y/N]: ' "$prompt"
    read -r reply || reply=""
    case "${reply:-N}" in
      y|Y|yes|YES) return 0 ;;
      *) return 1 ;;
    esac
  fi
}

require_cmd() {
  local cmd="$1"
  local hint="${2:-Install $cmd and make sure it is on your PATH.}"
  if ! command -v "$cmd" >/dev/null 2>&1; then
    die "Required command not found: '$cmd'. $hint"
  fi
}

# Safely read KEY=VALUE from a .env file without executing it.
read_env_value() {
  local file="$1"
  local key="$2"
  local line value=""
  [[ -f "$file" ]] || return 1

  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    case "$line" in
      "${key}="*)
        value="${line#*=}"
        ;;
    esac
  done <"$file"

  if [[ "$value" == \"*\" && "$value" == *\" ]]; then
    value="${value#\"}"
    value="${value%\"}"
  elif [[ "$value" == \'*\' && "$value" == *\' ]]; then
    value="${value#\'}"
    value="${value%\'}"
  fi

  printf '%s' "$value"
}

validate_port() {
  local port="$1"
  local label="${2:-port}"
  if ! [[ "$port" =~ ^[1-9][0-9]*$ ]] || ((port > 65535)); then
    err "Invalid $label: '$port'. Expected an integer between 1 and 65535."
    exit 2
  fi
}

get_app_port() {
  if [[ -n "${AIRPX_BACKEND_PORT_OVERRIDE:-}" ]]; then
    printf '%s' "$AIRPX_BACKEND_PORT_OVERRIDE"
    return 0
  fi
  local port=""
  if [[ -f "$AIRPX_ENV_FILE" ]]; then
    port="$(read_env_value "$AIRPX_ENV_FILE" "APP_PORT" || true)"
  fi
  printf '%s' "${port:-8080}"
}

get_dev_backend_port() {
  if [[ -n "${AIRPX_BACKEND_PORT_OVERRIDE:-}" ]]; then
    printf '%s' "$AIRPX_BACKEND_PORT_OVERRIDE"
  else
    printf '8080'
  fi
}

generate_local_secret() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex 16
  elif [[ -r /dev/urandom ]] && command -v od >/dev/null 2>&1; then
    od -An -tx1 -N16 /dev/urandom | tr -d ' \n'
    printf '\n'
  elif [[ -r /dev/urandom ]]; then
    local raw
    raw="$(dd if=/dev/urandom bs=256 count=1 2>/dev/null | LC_ALL=C tr -dc 'a-f0-9' || true)"
    printf '%s\n' "${raw:0:32}"
  else
    printf 'local-dev-%s-%s\n' "$$" "$(date +%s)"
  fi
}

create_backend_env_from_example() {
  if [[ ! -f "$AIRPX_ENV_EXAMPLE" ]]; then
    die "Template file not found: $AIRPX_ENV_EXAMPLE"
  fi
  if [[ -f "$AIRPX_ENV_FILE" ]]; then
    return 0
  fi

  local db_pass bootstrap_pass line
  db_pass="$(generate_local_secret)"
  bootstrap_pass="$(generate_local_secret)"

  local tmp_file="${AIRPX_ENV_FILE}.tmp.$$"
  : >"$tmp_file"
  chmod 600 "$tmp_file"

  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    case "$line" in
      POSTGRES_PASSWORD=*)
        printf 'POSTGRES_PASSWORD=%s\n' "$db_pass" >>"$tmp_file"
        ;;
      DB_PASSWORD=*)
        printf 'DB_PASSWORD=%s\n' "$db_pass" >>"$tmp_file"
        ;;
      AUTH_BOOTSTRAP_PASSWORD=*)
        printf 'AUTH_BOOTSTRAP_PASSWORD=%s\n' "$bootstrap_pass" >>"$tmp_file"
        ;;
      CORS_ORIGINS=*)
        printf 'CORS_ORIGINS=http://localhost:%s,http://127.0.0.1:%s,http://localhost:%s,http://127.0.0.1:%s\n' \
          "$AIRPX_DEV_WEB_PORT" "$AIRPX_DEV_WEB_PORT" "$AIRPX_WEB_PORT" "$AIRPX_WEB_PORT" >>"$tmp_file"
        ;;
      *)
        printf '%s\n' "$line" >>"$tmp_file"
        ;;
    esac
  done <"$AIRPX_ENV_EXAMPLE"

  mv "$tmp_file" "$AIRPX_ENV_FILE"
  ok "Created $AIRPX_ENV_FILE with generated local credentials (chmod 600)."
}

check_docker_ready() {
  require_cmd docker "Install Docker Engine or Docker Desktop: https://docs.docker.com/get-docker/"
  if ! docker compose version >/dev/null 2>&1; then
    die "Docker Compose v2 plugin ('docker compose') is not available. Install or update Docker Compose."
  fi
  if ! docker info >/dev/null 2>&1; then
    die "Cannot reach the Docker daemon. Start Docker and ensure your user has permission to access the Docker socket."
  fi
}

check_backend_env() {
  if [[ ! -f "$AIRPX_ENV_FILE" ]]; then
    warn "Missing backend configuration file: $AIRPX_ENV_FILE"
    if is_interactive && [[ -f "$AIRPX_ENV_EXAMPLE" ]]; then
      if confirm_prompt "Create backend/.env from backend/.env.example with generated local passwords?" "Y"; then
        create_backend_env_from_example
      else
        err "Cannot run Docker Compose without backend/.env."
        printf 'Create it manually with:\n  cp %s %s\n' "$AIRPX_ENV_EXAMPLE" "$AIRPX_ENV_FILE" >&2
        exit 1
      fi
    else
      err "Missing backend configuration file: $AIRPX_ENV_FILE"
      printf 'Create it from the template first:\n' >&2
      printf '  cp %s %s\n' "$AIRPX_ENV_EXAMPLE" "$AIRPX_ENV_FILE" >&2
      printf 'Then replace the CHANGE_ME values in backend/.env and retry.\n' >&2
      exit 1
    fi
  fi

  local missing=()
  local key val
  for key in POSTGRES_DB POSTGRES_USER POSTGRES_PASSWORD DB_NAME DB_USER DB_PASSWORD; do
    val="$(read_env_value "$AIRPX_ENV_FILE" "$key" || true)"
    if [[ -z "$val" ]]; then
      missing+=("$key")
    fi
  done

  if ((${#missing[@]} > 0)); then
    die "Missing required value(s) in backend/.env: ${missing[*]}. See backend/.env.example."
  fi

  local pg_db pg_user pg_pass db_name db_user db_pass
  pg_db="$(read_env_value "$AIRPX_ENV_FILE" "POSTGRES_DB")"
  pg_user="$(read_env_value "$AIRPX_ENV_FILE" "POSTGRES_USER")"
  pg_pass="$(read_env_value "$AIRPX_ENV_FILE" "POSTGRES_PASSWORD")"
  db_name="$(read_env_value "$AIRPX_ENV_FILE" "DB_NAME")"
  db_user="$(read_env_value "$AIRPX_ENV_FILE" "DB_USER")"
  db_pass="$(read_env_value "$AIRPX_ENV_FILE" "DB_PASSWORD")"

  if [[ "$pg_db" != "$db_name" || "$pg_user" != "$db_user" || "$pg_pass" != "$db_pass" ]]; then
    die "Database credentials mismatch in backend/.env: POSTGRES_DB/USER/PASSWORD must match DB_NAME/USER/PASSWORD."
  fi

  if grep -Eq '=[[:space:]]*CHANGE_ME([[:space:]]|$)' "$AIRPX_ENV_FILE"; then
    warn "backend/.env still contains CHANGE_ME placeholder values. Replace them before using real data."
  fi
}

check_java_ready() {
  require_cmd java "Install Java 21 (JDK 21) to run the Quarkus backend locally."
  local version_line major
  version_line="$(java -version 2>&1 | head -n 1 || true)"
  major="$(printf '%s' "$version_line" | sed -n 's/.*"\([0-9][0-9]*\).*/\1/p')"
  if [[ -n "$major" && "$major" -lt 21 ]]; then
    die "Java 21 or newer is required for the backend, but detected: $version_line"
  fi
}

check_node_ready() {
  require_cmd node "Install Node.js (LTS) to run the web frontend locally."
  require_cmd npm "Install npm (bundled with Node.js) to run the web frontend locally."
}

port_in_use() {
  local port="$1"
  if command -v ss >/dev/null 2>&1; then
    ss -ltn 2>/dev/null | awk '{print $4}' | grep -E "[:.]${port}$" >/dev/null
    return $?
  elif command -v lsof >/dev/null 2>&1; then
    lsof -iTCP:"$port" -sTCP:LISTEN -Pn >/dev/null 2>&1
    return $?
  fi
  return 1
}

ensure_port_free() {
  local port="$1"
  local label="$2"
  if port_in_use "$port"; then
    die "Port $port is already in use, so $label cannot bind to it. Stop the conflicting process or run ./launch-scripts/stop.sh."
  fi
}

compose_cmd() {
  local env_overrides=()
  if [[ -n "${AIRPX_BACKEND_PORT_OVERRIDE:-}" ]]; then
    env_overrides+=("APP_PORT=$AIRPX_BACKEND_PORT_OVERRIDE")
  fi
  if [[ -n "${AIRPX_CORS_ORIGINS_OVERRIDE:-}" ]]; then
    env_overrides+=("CORS_ORIGINS=$AIRPX_CORS_ORIGINS_OVERRIDE")
  fi
  if [[ -n "${AIRPX_BOOTSTRAP_USER:-}" ]]; then
    env_overrides+=("AUTH_BOOTSTRAP_USERNAME=$AIRPX_BOOTSTRAP_USER")
  fi
  if [[ -n "${AIRPX_BOOTSTRAP_EMAIL:-}" ]]; then
    env_overrides+=("AUTH_BOOTSTRAP_EMAIL=$AIRPX_BOOTSTRAP_EMAIL")
  fi
  if [[ -n "${AIRPX_BOOTSTRAP_PASSWORD:-}" ]]; then
    env_overrides+=("AUTH_BOOTSTRAP_PASSWORD=$AIRPX_BOOTSTRAP_PASSWORD")
  fi

  if ((${#env_overrides[@]} > 0)); then
    env "${env_overrides[@]}" docker compose --env-file "$AIRPX_ENV_FILE" -f "$AIRPX_COMPOSE_FILE" "$@"
  else
    docker compose --env-file "$AIRPX_ENV_FILE" -f "$AIRPX_COMPOSE_FILE" "$@"
  fi
}

# Build optional Quarkus dev JVM properties from active startup overrides.
build_quarkus_dev_args() {
  QUARKUS_DEV_ARGS=()
  local dev_port
  dev_port="$(get_dev_backend_port)"
  if [[ "$dev_port" != "8080" ]]; then
    QUARKUS_DEV_ARGS+=("-Dquarkus.http.port=$dev_port")
  fi
  if [[ -n "${AIRPX_CORS_ORIGINS_OVERRIDE:-}" ]]; then
    QUARKUS_DEV_ARGS+=("-Dquarkus.http.cors.origins=$AIRPX_CORS_ORIGINS_OVERRIDE")
  elif [[ "$AIRPX_DEV_WEB_PORT" != "5173" ]]; then
    QUARKUS_DEV_ARGS+=("-Dquarkus.http.cors.origins=http://localhost:${AIRPX_DEV_WEB_PORT},http://127.0.0.1:${AIRPX_DEV_WEB_PORT},http://localhost:5173,http://127.0.0.1:5173")
  fi
  if [[ -n "${AIRPX_BOOTSTRAP_USER:-}" ]]; then
    QUARKUS_DEV_ARGS+=("-Dauth.bootstrap.username=$AIRPX_BOOTSTRAP_USER")
  fi
  if [[ -n "${AIRPX_BOOTSTRAP_EMAIL:-}" ]]; then
    QUARKUS_DEV_ARGS+=("-Dauth.bootstrap.email=$AIRPX_BOOTSTRAP_EMAIL")
  fi
  if [[ -n "${AIRPX_BOOTSTRAP_PASSWORD:-}" ]]; then
    QUARKUS_DEV_ARGS+=("-Dauth.bootstrap.password=$AIRPX_BOOTSTRAP_PASSWORD")
  fi
}

http_ok() {
  local url="$1"
  local timeout="${2:-3}"
  if command -v curl >/dev/null 2>&1; then
    curl --fail --silent --max-time "$timeout" "$url" >/dev/null 2>&1
  else
    return 1
  fi
}

api_health_ok() {
  local url="$1"
  local timeout="${2:-3}"
  if command -v curl >/dev/null 2>&1; then
    curl --fail --silent --max-time "$timeout" "$url" 2>/dev/null \
      | grep -Eq '"status"[[:space:]]*:[[:space:]]*"up"'
  else
    return 1
  fi
}

# Check localhost (both IPv6 ::1 and IPv4 127.0.0.1) so services like Vite on Node 20+
# that bind [::1] are detected reliably alongside IPv4-only Docker port mappings.
local_http_ok() {
  local port="$1"
  local path="${2:-}"
  local timeout="${3:-3}"
  http_ok "http://localhost:${port}${path}" "$timeout" \
    || http_ok "http://127.0.0.1:${port}${path}" "$timeout"
}

local_api_health_ok() {
  local port="$1"
  local timeout="${2:-3}"
  api_health_ok "http://localhost:${port}/api" "$timeout" \
    || api_health_ok "http://127.0.0.1:${port}/api" "$timeout"
}

docker_available_fast() {
  command -v docker >/dev/null 2>&1 && [[ -f "$AIRPX_ENV_FILE" ]] && docker info >/dev/null 2>&1
}

container_running() {
  local service="$1"
  local running
  running="$(compose_cmd ps --status running --services 2>/dev/null || true)"
  grep -Fxq "$service" <<<"$running"
}

container_health() {
  local service="$1"
  local id status
  id="$(compose_cmd ps -a -q "$service" 2>/dev/null | head -n 1 || true)"
  [[ -n "$id" ]] || {
    printf 'not-created'
    return 0
  }
  status="$(docker inspect --format '{{.State.Status}}' "$id" 2>/dev/null || printf 'unknown')"
  if [[ "$status" == "restarting" || "$status" == "exited" || "$status" == "dead" || "$status" == "created" ]]; then
    printf '%s' "$status"
    return 0
  fi
  docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id" 2>/dev/null || printf 'unknown'
}

# Detect Flyway migration mismatch in compose logs and print concise diagnosis.
logs_have_flyway_mismatch() {
  local logs="$1"
  grep -Fq "FlywayValidateException" <<<"$logs"
}

extract_flyway_summary() {
  local logs="$1"
  printf '%s\n' "$logs" \
    | grep -E "FlywayValidateException|Detected applied migration|Migration checksum mismatch|Validate failed" \
    | head -n 4 || true
}

show_compose_logs() {
  local logs
  logs="$(compose_cmd logs --tail=50 --no-color "$@" 2>&1 || true)"

  if logs_have_flyway_mismatch "$logs"; then
    err "Database migration mismatch detected in quarkus-app (FlywayValidateException):"
    extract_flyway_summary "$logs" | sed 's/^/  /' >&2
    warn "This usually happens when your local Postgres Docker volume still has migrations from another git branch."
    warn "If this is disposable local demo data, reset volumes with: ./launch-scripts/stop.sh --volumes"
    return 0
  fi

  warn "Recent Docker logs for $*:"
  printf '%s\n' "$logs" >&2
}

# Returns 0 if the user chose to reset local volumes to recover from a Flyway mismatch, 1 otherwise.
offer_flyway_recovery() {
  local logs
  logs="$(compose_cmd logs --tail=60 --no-color app 2>&1 || true)"
  if ! logs_have_flyway_mismatch "$logs"; then
    return 1
  fi

  err "Backend failed Flyway validation against the existing local Postgres volume:"
  extract_flyway_summary "$logs" | sed 's/^/  /' >&2
  warn "This happens when the local Docker volume has migrations from a different branch."

  if is_interactive; then
    warn "Resetting deletes the local Docker database and stored demo photos (docker compose down -v)."
    if confirm_prompt "Reset local Docker volumes and retry startup now?" "N"; then
      info "Resetting local Docker volumes..."
      compose_cmd down -v || die "Failed to reset Docker volumes."
      ok "Local Docker volumes reset."
      return 0
    fi
  else
    warn "To reset disposable local demo data, run: ./launch-scripts/stop.sh --volumes"
  fi
  return 1
}

wait_for_service() {
  local label="$1"
  local check_fn="$2"
  local timeout_sec="$3"
  local liveness_fn="${4:-}"
  local elapsed=0
  local interval=1
  local frames='|/-\'
  local frame_idx=0

  if [[ -t 1 && "${TERM:-}" != "dumb" ]]; then
    while ((elapsed < timeout_sec)); do
      if "$check_fn"; then
        printf '\r\033[K'
        ok "$label is ready (${elapsed}s)."
        return 0
      fi
      if [[ -n "$liveness_fn" ]] && ! "$liveness_fn"; then
        printf '\r\033[K'
        err "$label stopped or crashed before becoming ready."
        return 1
      fi
      local ch="${frames:$frame_idx:1}"
      printf '\r%s[%s]%s Waiting for %s (%ds / %ds)...\033[K' \
        "$_CLR_CYAN" "$ch" "$_CLR_RESET" "$label" "$elapsed" "$timeout_sec"
      frame_idx=$(((frame_idx + 1) % 4))
      sleep "$interval"
      elapsed=$((elapsed + interval))
    done
    printf '\r\033[K'
    err "Timed out after ${timeout_sec}s waiting for $label."
    return 1
  fi

  info "Waiting for $label (timeout: ${timeout_sec}s)..."
  while ((elapsed < timeout_sec)); do
    if "$check_fn"; then
      ok "$label is ready."
      return 0
    fi
    if [[ -n "$liveness_fn" ]] && ! "$liveness_fn"; then
      err "$label stopped or crashed before becoming ready."
      return 1
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done

  err "Timed out after ${timeout_sec}s waiting for $label."
  return 1
}

open_in_browser() {
  local url="$1"
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$url" >/dev/null 2>&1 &
    ok "Opened $url in your browser."
    return 0
  elif command -v open >/dev/null 2>&1; then
    open "$url" >/dev/null 2>&1 &
    ok "Opened $url in your browser."
    return 0
  elif command -v cmd.exe >/dev/null 2>&1; then
    cmd.exe /c start "" "$url" >/dev/null 2>&1 &
    ok "Opened $url in your browser."
    return 0
  fi
  info "Open this URL in your browser: $url"
  return 1
}

ensure_run_dir() {
  mkdir -p "$AIRPX_RUN_DIR"
  chmod 700 "$AIRPX_RUN_DIR" 2>/dev/null || true
}

valid_pid() {
  local pid="$1"
  [[ "$pid" =~ ^[1-9][0-9]*$ && "$pid" -gt 1 ]]
}

save_dev_pid() {
  local name="$1"
  local pid="$2"
  valid_pid "$pid" || return 1
  ensure_run_dir
  printf '%s\n' "$pid" >"$AIRPX_RUN_DIR/${name}.pid"
}

remove_dev_pid() {
  local name="$1"
  rm -f "$AIRPX_RUN_DIR/${name}.pid"
}

pid_alive() {
  local pid="$1"
  valid_pid "$pid" && kill -0 "$pid" 2>/dev/null
}

# Collect a process and all its descendants (children first, root last).
collect_process_tree() {
  local root_pid="$1"
  local child
  valid_pid "$root_pid" || return 0

  if command -v pgrep >/dev/null 2>&1; then
    while IFS= read -r child; do
      child="${child#"${child%%[![:space:]]*}"}"
      child="${child%"${child##*[![:space:]]}"}"
      if valid_pid "$child"; then
        collect_process_tree "$child"
      fi
    done < <(pgrep -P "$root_pid" 2>/dev/null || true)
  elif command -v ps >/dev/null 2>&1; then
    while IFS= read -r child; do
      child="${child#"${child%%[![:space:]]*}"}"
      child="${child%"${child##*[![:space:]]}"}"
      if valid_pid "$child"; then
        collect_process_tree "$child"
      fi
    done < <(ps -o pid= --ppid "$root_pid" 2>/dev/null || true)
  fi

  printf '%s\n' "$root_pid"
}

# Terminate a process and all its descendants cleanly, waiting for every PID in the tree.
kill_process_tree() {
  local root_pid="$1"
  local signal="${2:-TERM}"
  local p
  local pids=()

  valid_pid "$root_pid" || return 0

  while IFS= read -r p; do
    if valid_pid "$p"; then
      pids+=("$p")
    fi
  done < <(collect_process_tree "$root_pid")

  for p in ${pids[@]+"${pids[@]}"}; do
    kill "-$signal" "$p" 2>/dev/null || true
  done
}

terminate_process_tree_gracefully() {
  local root_pid="$1"
  local label="$2"
  local p still_alive waited=0
  local pids=()

  valid_pid "$root_pid" || return 1

  while IFS= read -r p; do
    if valid_pid "$p"; then
      pids+=("$p")
    fi
  done < <(collect_process_tree "$root_pid")

  if ((${#pids[@]} == 0)); then
    return 1
  fi

  for p in "${pids[@]}"; do
    kill -TERM "$p" 2>/dev/null || true
  done

  while ((waited < 10)); do
    still_alive=0
    for p in "${pids[@]}"; do
      if kill -0 "$p" 2>/dev/null; then
        still_alive=1
        break
      fi
    done
    if ((still_alive == 0)); then
      return 0
    fi
    sleep 1
    waited=$((waited + 1))
  done

  warn "Local $label (PID $root_pid) did not exit gracefully; sending SIGKILL to remaining processes."
  for p in "${pids[@]}"; do
    if kill -0 "$p" 2>/dev/null; then
      kill -KILL "$p" 2>/dev/null || true
    fi
  done
  return 0
}

stop_tracked_dev_process() {
  local name="$1"
  local pid_file="$AIRPX_RUN_DIR/${name}.pid"
  [[ -f "$pid_file" ]] || return 1

  local pid
  pid="$(cat "$pid_file" 2>/dev/null || true)"
  rm -f "$pid_file"

  if ! valid_pid "$pid" || ! kill -0 "$pid" 2>/dev/null; then
    return 1
  fi

  info "Stopping local $name process (PID $pid)..."
  terminate_process_tree_gracefully "$pid" "$name"
  ok "Stopped local $name."
  return 0
}
