#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=launch-scripts/lib.sh
source "$SCRIPT_DIR/launch-scripts/lib.sh"

ACTION=""
MODE=""
COMPONENTS_ARG=""
BUILD=true
FOLLOW_LOGS=false
EXTRA_ARGS=()
FROM_TUI=false

SEL_DB=1
SEL_BACKEND=1
SEL_FRONTEND=1

TUI_CURSOR=0
TUI_MODE_IDX=0
TUI_KEY=""
TUI_EVENT="redraw"
TUI_FLASH=""
TUI_FLASH_KIND=""
_TUI_ACTIVE=0
_ORIG_STTY=""

ST_DB=""
ST_BACKEND=""
ST_FRONTEND=""
TUI_APP_FLYWAY_MISMATCH=false
TUI_APP_BAD_STATE=""

usage() {
  cat <<'USAGE'
Usage: ./launch-demo.sh [OPTION]

Launch airpx PhotoCloud interactively (single-screen TUI with arrow keys,
live component status, and mode switching) or directly via CLI flags.

Product launch options:
  --docker              Start full product via Docker Compose (db + backend + web on http://127.0.0.1:8081)
  --dev                 Start full product locally (Quarkus dev + Vite dev on http://localhost:5173)
  --hybrid              Start Docker backend (db + app) with local Vite dev frontend on http://localhost:5173
  --select              Open the interactive component launcher (default in a terminal)
  --components LIST     Start specific comma-separated components: db, backend, frontend, all
                        (combine with --docker, --dev, or --hybrid; defaults to --docker)

Single-component & management shortcuts:
  --db [ARGS]           Run launch-scripts/start-db.sh (forwards remaining args)
  --backend [ARGS]      Run launch-scripts/start-backend.sh (forwards remaining args)
  --frontend [ARGS]     Run launch-scripts/start-frontend.sh (forwards remaining args)
  --status              Run launch-scripts/status.sh
  --stop [ARGS]         Run launch-scripts/stop.sh (forwards remaining args, e.g. --volumes)

Modifiers & startup variable options:
  --env-file PATH           Use a custom backend .env file (default: backend/.env)
  --backend-port PORT       Override backend API port (Docker APP_PORT / Quarkus HTTP port)
  --frontend-port PORT      Override local Vite dev server port (default: 5173)
  --api-url URL             Override VITE_API_BASE_URL for the web frontend (default: /api)
  --cors-origins LIST       Override allowed CORS origins (comma-separated)
  --bootstrap-user USER     Override AUTH_BOOTSTRAP_USERNAME on startup
  --bootstrap-email EMAIL   Override AUTH_BOOTSTRAP_EMAIL on startup
                            (set AUTH_BOOTSTRAP_PASSWORD via env var, backend/.env, or TUI 'c' config)
  --no-build                Skip rebuilding Docker images (Docker modes)
  --logs                    Follow Docker Compose logs after startup (Docker modes)

  -h, --help                Show this help message

Examples:
  ./launch-demo.sh
  ./launch-demo.sh --docker
  ./launch-demo.sh --dev --backend-port 8090 --frontend-port 3000
  ./launch-demo.sh --components db,backend --docker --env-file /path/to/.env
  ./launch-demo.sh --components backend,frontend --hybrid
USAGE
}

while (($#)); do
  case "$1" in
    --docker)
      MODE="docker"
      shift
      ;;
    --dev)
      MODE="dev"
      shift
      ;;
    --hybrid)
      MODE="hybrid"
      shift
      ;;
    --select)
      ACTION="select"
      shift
      ;;
    --components)
      (($# >= 2)) || {
        err "Option --components requires a comma-separated list (e.g. db,backend)."
        usage >&2
        exit 2
      }
      ACTION="components"
      COMPONENTS_ARG="$2"
      shift 2
      ;;
    --components=*)
      ACTION="components"
      COMPONENTS_ARG="${1#*=}"
      shift
      ;;
    --db)
      ACTION="db"
      shift
      EXTRA_ARGS=("$@")
      break
      ;;
    --backend)
      ACTION="backend"
      shift
      EXTRA_ARGS=("$@")
      break
      ;;
    --frontend)
      ACTION="frontend"
      shift
      EXTRA_ARGS=("$@")
      break
      ;;
    --status)
      ACTION="status"
      shift
      ;;
    --stop)
      ACTION="stop"
      shift
      EXTRA_ARGS=("$@")
      break
      ;;
    --env-file)
      (($# >= 2)) || { err "Option --env-file requires a file path."; usage >&2; exit 2; }
      AIRPX_ENV_FILE="$2"
      shift 2
      ;;
    --env-file=*)
      AIRPX_ENV_FILE="${1#*=}"
      shift
      ;;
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
    --api-url)
      (($# >= 2)) || { err "Option --api-url requires a URL."; usage >&2; exit 2; }
      AIRPX_API_BASE_URL="$2"
      shift 2
      ;;
    --api-url=*)
      AIRPX_API_BASE_URL="${1#*=}"
      shift
      ;;
    --cors-origins)
      (($# >= 2)) || { err "Option --cors-origins requires a value."; usage >&2; exit 2; }
      AIRPX_CORS_ORIGINS_OVERRIDE="$2"
      shift 2
      ;;
    --cors-origins=*)
      AIRPX_CORS_ORIGINS_OVERRIDE="${1#*=}"
      shift
      ;;
    --bootstrap-user)
      (($# >= 2)) || { err "Option --bootstrap-user requires a value."; usage >&2; exit 2; }
      AIRPX_BOOTSTRAP_USER="$2"
      shift 2
      ;;
    --bootstrap-user=*)
      AIRPX_BOOTSTRAP_USER="${1#*=}"
      shift
      ;;
    --bootstrap-email)
      (($# >= 2)) || { err "Option --bootstrap-email requires a value."; usage >&2; exit 2; }
      AIRPX_BOOTSTRAP_EMAIL="$2"
      shift 2
      ;;
    --bootstrap-email=*)
      AIRPX_BOOTSTRAP_EMAIL="${1#*=}"
      shift
      ;;
    --no-build)
      BUILD=false
      shift
      ;;
    --logs)
      FOLLOW_LOGS=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      err "Unknown option: $1"
      usage >&2
      exit 2
      ;;
  esac
done

parse_components_arg() {
  local raw="$1"
  local item cleaned
  SEL_DB=0
  SEL_BACKEND=0
  SEL_FRONTEND=0

  local old_ifs="$IFS"
  IFS=','
  for item in $raw; do
    cleaned="${item//[[:space:]]/}"
    case "$cleaned" in
      db|database|postgres) SEL_DB=1 ;;
      backend|api|app) SEL_BACKEND=1 ;;
      frontend|web|webapp) SEL_FRONTEND=1 ;;
      all)
        SEL_DB=1
        SEL_BACKEND=1
        SEL_FRONTEND=1
        ;;
      "") ;;
      *)
        IFS="$old_ifs"
        err "Unknown component '$cleaned'. Valid values: db, backend, frontend, all."
        exit 2
        ;;
    esac
  done
  IFS="$old_ifs"

  if ((SEL_DB == 0 && SEL_BACKEND == 0 && SEL_FRONTEND == 0)); then
    err "No components selected."
    exit 2
  fi
}

mode_name_from_idx() {
  case "$1" in
    0) printf 'docker' ;;
    1) printf 'dev' ;;
    2) printf 'hybrid' ;;
    *) printf 'docker' ;;
  esac
}

mode_idx_from_name() {
  case "$1" in
    docker) printf '0' ;;
    dev) printf '1' ;;
    hybrid) printf '2' ;;
    *) printf '0' ;;
  esac
}

export_runtime_overrides() {
  export AIRPX_ENV_FILE
  export AIRPX_BACKEND_PORT_OVERRIDE
  export AIRPX_DEV_WEB_PORT
  export AIRPX_API_BASE_URL
  export AIRPX_CORS_ORIGINS_OVERRIDE
  export AIRPX_BOOTSTRAP_USER
  export AIRPX_BOOTSTRAP_EMAIL
  export AIRPX_BOOTSTRAP_PASSWORD
}

active_overrides_summary() {
  local items=()
  if [[ "$AIRPX_ENV_FILE" != "$AIRPX_BACKEND_DIR/.env" ]]; then
    items+=("env=$AIRPX_ENV_FILE")
  fi
  if [[ -n "${AIRPX_BACKEND_PORT_OVERRIDE:-}" ]]; then
    items+=("backend=:$AIRPX_BACKEND_PORT_OVERRIDE")
  fi
  if [[ "$AIRPX_DEV_WEB_PORT" != "5173" ]]; then
    items+=("frontend=:$AIRPX_DEV_WEB_PORT")
  fi
  if [[ -n "${AIRPX_API_BASE_URL:-}" ]]; then
    items+=("api=$AIRPX_API_BASE_URL")
  fi
  if [[ -n "${AIRPX_CORS_ORIGINS_OVERRIDE:-}" ]]; then
    items+=("cors=custom")
  fi
  if [[ -n "${AIRPX_BOOTSTRAP_USER:-}" || -n "${AIRPX_BOOTSTRAP_EMAIL:-}" || -n "${AIRPX_BOOTSTRAP_PASSWORD:-}" ]]; then
    items+=("bootstrap=custom")
  fi

  if ((${#items[@]} == 0)); then
    return 0
  fi
  local out="" item
  for item in "${items[@]}"; do
    if [[ -n "$out" ]]; then
      out="${out}, ${item}"
    else
      out="$item"
    fi
  done
  printf '%s' "$out"
}

mode_description() {
  local app_port dev_port
  app_port="$(get_app_port)"
  dev_port="$(get_dev_backend_port)"
  case "$1" in
    0) printf 'Containers via Docker Compose (Web :%s, API :%s)' "$AIRPX_WEB_PORT" "$app_port" ;;
    1) printf 'Local Quarkus Dev (Dev Services DB) + Vite HMR (Web :%s, API :%s)' "$AIRPX_DEV_WEB_PORT" "$dev_port" ;;
    2) printf 'Docker DB + Backend (:%s) + Local Vite HMR (:%s)' "$app_port" "$AIRPX_DEV_WEB_PORT" ;;
  esac
}

_tui_enter() {
  if [[ "$_TUI_ACTIVE" -eq 0 && -t 0 && -t 1 ]]; then
    _ORIG_STTY="$(stty -g 2>/dev/null || true)"
    printf '\033[?25l'
    _TUI_ACTIVE=1
  fi
}

_tui_leave() {
  if [[ "$_TUI_ACTIVE" -eq 1 ]]; then
    printf '\033[?25h'
    if [[ -n "$_ORIG_STTY" ]]; then
      stty "$_ORIG_STTY" 2>/dev/null || true
    fi
    _TUI_ACTIVE=0
  fi
}

_tui_exit_trap() {
  _tui_leave
  if [[ -n "$_ORIG_STTY" ]]; then
    stty "$_ORIG_STTY" 2>/dev/null || true
  fi
}

_tui_pause() {
  printf '\n%sPress any key to return to launcher...%s' "$_CLR_DIM" "$_CLR_RESET"
  IFS= read -rsn1 _ || true
  printf '\n'
}

_format_badge() {
  local kind="$1"
  local text="$2"
  case "$kind" in
    ok)   printf '%s● %s%s' "$_CLR_GREEN" "$text" "$_CLR_RESET" ;;
    warn) printf '%s● %s%s' "$_CLR_YELLOW" "$text" "$_CLR_RESET" ;;
    err)  printf '%s✗ %s%s' "$_CLR_RED" "$text" "$_CLR_RESET" ;;
    *)    printf '%s○ %s%s' "$_CLR_DIM" "$text" "$_CLR_RESET" ;;
  esac
}

refresh_tui_statuses() {
  local app_port docker_ok=false
  local db_state="stopped" app_state="stopped" web_state="stopped"
  local api_docker_up=false api_dev_up=false web_docker_up=false web_dev_up=false

  app_port="$(get_app_port)"
  TUI_APP_FLYWAY_MISMATCH=false
  TUI_APP_BAD_STATE=""

  if docker_available_fast; then
    docker_ok=true
    local ps_line ps_svc ps_state ps_health
    while IFS='|' read -r ps_svc ps_state ps_health; do
      local effective="$ps_state"
      if [[ "$ps_state" == "running" && -n "$ps_health" ]]; then
        effective="$ps_health"
      fi
      case "$ps_svc" in
        db)  db_state="$effective" ;;
        app) app_state="$effective" ;;
        web) web_state="$effective" ;;
      esac
    done < <(compose_cmd ps -a --format '{{.Service}}|{{.State}}|{{.Health}}' 2>/dev/null || true)
  fi

  if local_api_health_ok "$app_port" 1; then
    api_docker_up=true
  fi
  if [[ "$app_port" != "8080" ]] && local_api_health_ok 8080 1; then
    api_dev_up=true
  fi
  if local_http_ok "$AIRPX_WEB_PORT" "" 1; then
    web_docker_up=true
  fi
  if local_http_ok "$AIRPX_DEV_WEB_PORT" "" 1; then
    web_dev_up=true
  fi

  # Database badge
  case "$db_state" in
    healthy|running) ST_DB="$(_format_badge ok "running")" ;;
    starting)        ST_DB="$(_format_badge warn "starting")" ;;
    restarting|unhealthy|exited|dead) ST_DB="$(_format_badge err "$db_state")" ;;
    *)               ST_DB="$(_format_badge dim "stopped")" ;;
  esac

  # Backend badge
  if [[ "$api_docker_up" == true ]]; then
    if [[ "$app_state" == "healthy" || "$app_state" == "running" ]]; then
      ST_BACKEND="$(_format_badge ok "docker (:${app_port})")"
    else
      ST_BACKEND="$(_format_badge ok "local (:${app_port})")"
    fi
  elif [[ "$api_dev_up" == true ]]; then
    ST_BACKEND="$(_format_badge ok "local (:8080)")"
  else
    case "$app_state" in
      starting)        ST_BACKEND="$(_format_badge warn "starting")" ;;
      restarting|unhealthy|exited|dead)
        ST_BACKEND="$(_format_badge err "$app_state")"
        TUI_APP_BAD_STATE="$app_state"
        if [[ "$docker_ok" == true ]]; then
          local app_logs
          app_logs="$(compose_cmd logs --tail=30 --no-color app 2>&1 || true)"
          if logs_have_flyway_mismatch "$app_logs"; then
            TUI_APP_FLYWAY_MISMATCH=true
          fi
        fi
        ;;
      *)               ST_BACKEND="$(_format_badge dim "stopped")" ;;
    esac
  fi

  # Frontend badge
  if [[ "$web_docker_up" == true && "$web_dev_up" == true ]]; then
    ST_FRONTEND="$(_format_badge ok "docker + vite")"
  elif [[ "$web_dev_up" == true ]]; then
    ST_FRONTEND="$(_format_badge ok "vite (:${AIRPX_DEV_WEB_PORT})")"
  elif [[ "$web_docker_up" == true ]]; then
    ST_FRONTEND="$(_format_badge ok "docker (:${AIRPX_WEB_PORT})")"
  else
    case "$web_state" in
      starting)        ST_FRONTEND="$(_format_badge warn "starting")" ;;
      restarting|unhealthy|exited|dead) ST_FRONTEND="$(_format_badge err "$web_state")" ;;
      *)               ST_FRONTEND="$(_format_badge dim "stopped")" ;;
    esac
  fi
}

_render_mode_pill() {
  local idx="$1"
  local label="$2"
  if ((TUI_MODE_IDX == idx)); then
    printf '%s %s %s' "$_CLR_REV" "$label" "$_CLR_RESET"
  else
    printf '%s %s %s' "$_CLR_DIM" "$label" "$_CLR_RESET"
  fi
}

_render_component_row() {
  local row_idx="$1"
  local selected="$2"
  local num="$3"
  local name="$4"
  local desc="$5"
  local status_badge="$6"
  local ptr=" " box=" "

  if ((TUI_CURSOR == row_idx)); then
    ptr="${_CLR_CYAN}▸${_CLR_RESET}"
  fi
  if ((selected == 1)); then
    box="${_CLR_GREEN}x${_CLR_RESET}"
  fi

  if ((TUI_CURSOR == row_idx)); then
    printf '  %s [%s] %s%s) %-10s%s %-22s %s\n' \
      "$ptr" "$box" "$_CLR_BOLD" "$num" "$name" "$_CLR_RESET" "$desc" "$status_badge"
  else
    printf '  %s [%s] %s) %-10s %-22s %s\n' \
      "$ptr" "$box" "$num" "$name" "$desc" "$status_badge"
  fi
}

render_tui() {
  printf '\033[H\033[J'
  printf '%s╭─────────────────────────────────────────────────────────────╮%s\n' "$_CLR_CYAN" "$_CLR_RESET"
  printf '%s│%s  %sairpx PhotoCloud Launcher%s                                  %s│%s\n' \
    "$_CLR_CYAN" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_CYAN" "$_CLR_RESET"
  printf '%s╰─────────────────────────────────────────────────────────────╯%s\n\n' "$_CLR_CYAN" "$_CLR_RESET"

  printf '  %sMode:%s  %s  %s  %s\n' \
    "$_CLR_BOLD" "$_CLR_RESET" \
    "$(_render_mode_pill 0 "Docker Compose")" \
    "$(_render_mode_pill 1 "Local Dev")" \
    "$(_render_mode_pill 2 "Hybrid")"
  printf '  %s%s%s\n\n' "$_CLR_DIM" "$(mode_description "$TUI_MODE_IDX")" "$_CLR_RESET"

  printf '  %sComponents:%s\n' "$_CLR_BOLD" "$_CLR_RESET"
  _render_component_row 0 "$SEL_DB"       1 "Database" "PostgreSQL (Docker)"  "$ST_DB"
  _render_component_row 1 "$SEL_BACKEND"  2 "Backend"  "Quarkus REST API"     "$ST_BACKEND"
  _render_component_row 2 "$SEL_FRONTEND" 3 "Frontend" "React / Vite Webapp"  "$ST_FRONTEND"

  local overrides_text
  overrides_text="$(active_overrides_summary)"
  if [[ -n "$overrides_text" ]]; then
    printf '\n  %sOverrides:%s %s\n' "$_CLR_CYAN" "$_CLR_RESET" "$overrides_text"
  fi

  if [[ "$TUI_APP_FLYWAY_MISMATCH" == true ]]; then
    if ((TUI_MODE_IDX != 1 && (SEL_BACKEND == 1 || (TUI_MODE_IDX == 0 && SEL_FRONTEND == 1)))); then
      printf '\n  %s[!] Backend has a Flyway migration mismatch in the local Postgres volume (press Enter to auto-offer reset, or "l" for logs).%s\n' \
        "$_CLR_YELLOW" "$_CLR_RESET"
    else
      printf '\n  %s[!] Docker backend has a Flyway migration mismatch (press "l" for logs or "x" to stop).%s\n' \
        "$_CLR_YELLOW" "$_CLR_RESET"
    fi
  elif [[ -n "$TUI_APP_BAD_STATE" ]]; then
    printf '\n  %s[!] Docker backend container is %s (press "l" to view logs).%s\n' \
      "$_CLR_YELLOW" "$TUI_APP_BAD_STATE" "$_CLR_RESET"
  fi

  if [[ -n "$TUI_FLASH" ]]; then
    if [[ "$TUI_FLASH_KIND" == "ok" ]]; then
      printf '\n  %s%s%s\n' "$_CLR_GREEN" "$TUI_FLASH" "$_CLR_RESET"
    elif [[ "$TUI_FLASH_KIND" == "err" ]]; then
      printf '\n  %s%s%s\n' "$_CLR_RED" "$TUI_FLASH" "$_CLR_RESET"
    else
      printf '\n  %s%s%s\n' "$_CLR_YELLOW" "$TUI_FLASH" "$_CLR_RESET"
    fi
  fi

  printf '\n  %s───────────────────────────────────────────────────────────%s\n' "$_CLR_DIM" "$_CLR_RESET"
  printf '  %s↑/↓%s move   %sSpace/1-3%s toggle   %s←/→/Tab/m%s mode   %sa/n%s all/none   %sc%s config\n' \
    "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET"
  printf '  %sEnter%s start   %so%s open web   %sl%s logs   %ss%s status   %sr%s refresh   %sx%s stop   %sq%s quit\n' \
    "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET" \
    "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET"
}

# Reads a single key directly into TUI_KEY (no command-substitution subshell so signals work cleanly).
tui_read_key() {
  local key="" rest="" esc_timeout="1"
  if ((${BASH_VERSINFO[0]:-3} >= 4)); then
    esc_timeout="0.05"
  fi

  if ! IFS= read -rsn1 key; then
    TUI_KEY="EOF"
    return 0
  fi

  if [[ "$key" == $'\x1b' ]]; then
    if IFS= read -rsn2 -t "$esc_timeout" rest; then
      case "$rest" in
        "[A"|"OA") TUI_KEY="UP" ;;
        "[B"|"OB") TUI_KEY="DOWN" ;;
        "[C"|"OC") TUI_KEY="RIGHT" ;;
        "[D"|"OD") TUI_KEY="LEFT" ;;
        *)         TUI_KEY="ESC" ;;
      esac
    else
      TUI_KEY="ESC"
    fi
    return 0
  fi

  case "$key" in
    "")    TUI_KEY="ENTER" ;;
    " ")   TUI_KEY="SPACE" ;;
    $'\t') TUI_KEY="TAB" ;;
    *)     TUI_KEY="$key" ;;
  esac
}

# Pure state handler for TUI keys. Sets TUI_EVENT to:
#   redraw | launch | refresh | status | logs | open | stop | quit
tui_handle_key() {
  local key="$1"
  TUI_EVENT="redraw"
  TUI_FLASH=""
  TUI_FLASH_KIND=""

  case "$key" in
    UP|k|K)
      TUI_CURSOR=$(((TUI_CURSOR + 2) % 3))
      ;;
    DOWN|j|J)
      TUI_CURSOR=$(((TUI_CURSOR + 1) % 3))
      ;;
    RIGHT|TAB|m|M)
      TUI_MODE_IDX=$(((TUI_MODE_IDX + 1) % 3))
      MODE="$(mode_name_from_idx "$TUI_MODE_IDX")"
      ;;
    LEFT|h|H)
      TUI_MODE_IDX=$(((TUI_MODE_IDX + 2) % 3))
      MODE="$(mode_name_from_idx "$TUI_MODE_IDX")"
      ;;
    SPACE)
      case "$TUI_CURSOR" in
        0) SEL_DB=$((1 - SEL_DB)) ;;
        1) SEL_BACKEND=$((1 - SEL_BACKEND)) ;;
        2) SEL_FRONTEND=$((1 - SEL_FRONTEND)) ;;
      esac
      ;;
    1)
      TUI_CURSOR=0
      SEL_DB=$((1 - SEL_DB))
      ;;
    2)
      TUI_CURSOR=1
      SEL_BACKEND=$((1 - SEL_BACKEND))
      ;;
    3)
      TUI_CURSOR=2
      SEL_FRONTEND=$((1 - SEL_FRONTEND))
      ;;
    a|A)
      SEL_DB=1
      SEL_BACKEND=1
      SEL_FRONTEND=1
      ;;
    n|N)
      SEL_DB=0
      SEL_BACKEND=0
      SEL_FRONTEND=0
      ;;
    ENTER)
      if ((SEL_DB == 0 && SEL_BACKEND == 0 && SEL_FRONTEND == 0)); then
        TUI_FLASH="Select at least one component first (Space, 1-3, or 'a')."
        TUI_FLASH_KIND="warn"
      else
        MODE="$(mode_name_from_idx "$TUI_MODE_IDX")"
        TUI_EVENT="launch"
      fi
      ;;
    r|R)
      TUI_EVENT="refresh"
      ;;
    c|C)
      TUI_EVENT="config"
      ;;
    s|S)
      TUI_EVENT="status"
      ;;
    l|L)
      TUI_EVENT="logs"
      ;;
    o|O)
      TUI_EVENT="open"
      ;;
    x|X)
      TUI_EVENT="stop"
      ;;
    q|Q|EOF)
      TUI_EVENT="quit"
      ;;
  esac
}

tui_configure_variables() {
  local input pass_label
  while true; do
    if [[ -n "${AIRPX_BOOTSTRAP_PASSWORD:-}" ]]; then
      pass_label="(set)"
    else
      pass_label="(from .env / unset)"
    fi

    printf '\n%sStartup Variables (session overrides)%s\n' "$_CLR_BOLD" "$_CLR_RESET"
    printf '  1) Backend .env file:   %s\n' "$AIRPX_ENV_FILE"
    printf '  2) Backend API port:    %s\n' "${AIRPX_BACKEND_PORT_OVERRIDE:-$(get_app_port) (default)}"
    printf '  3) Frontend dev port:   %s\n' "$AIRPX_DEV_WEB_PORT"
    printf '  4) Frontend API URL:    %s\n' "${AIRPX_API_BASE_URL:-/api (default)}"
    printf '  5) CORS origins:        %s\n' "${AIRPX_CORS_ORIGINS_OVERRIDE:-(from .env / default)}"
    printf '  6) Bootstrap user:      %s\n' "${AIRPX_BOOTSTRAP_USER:-(from .env / unset)}"
    printf '  7) Bootstrap email:     %s\n' "${AIRPX_BOOTSTRAP_EMAIL:-(from .env / unset)}"
    printf '  8) Bootstrap password:  %s\n' "$pass_label"
    printf '  r) Reset all overrides to defaults\n'
    printf '  0 / Enter) Back to launcher\n'
    printf 'Edit setting [0-8, r]: '

    read -r input || return 0
    case "$input" in
      ""|0|q|Q)
        export_runtime_overrides
        return 0
        ;;
      1)
        printf 'Backend .env file path (Enter to keep, "-" for default): '
        read -r input || continue
        if [[ "$input" == "-" ]]; then
          AIRPX_ENV_FILE="$AIRPX_BACKEND_DIR/.env"
        elif [[ -n "$input" ]]; then
          AIRPX_ENV_FILE="$input"
        fi
        ;;
      2)
        printf 'Backend API port 1-65535 (Enter to keep, "-" for default): '
        read -r input || continue
        if [[ "$input" == "-" ]]; then
          AIRPX_BACKEND_PORT_OVERRIDE=""
        elif [[ -n "$input" ]]; then
          if [[ "$input" =~ ^[1-9][0-9]*$ ]] && ((input <= 65535)); then
            AIRPX_BACKEND_PORT_OVERRIDE="$input"
          else
            warn "Invalid port '$input'. Must be an integer between 1 and 65535."
          fi
        fi
        ;;
      3)
        printf 'Frontend dev port 1-65535 (Enter to keep, "-" for 5173): '
        read -r input || continue
        if [[ "$input" == "-" ]]; then
          AIRPX_DEV_WEB_PORT="5173"
        elif [[ -n "$input" ]]; then
          if [[ "$input" =~ ^[1-9][0-9]*$ ]] && ((input <= 65535)); then
            AIRPX_DEV_WEB_PORT="$input"
          else
            warn "Invalid port '$input'. Must be an integer between 1 and 65535."
          fi
        fi
        ;;
      4)
        printf 'VITE_API_BASE_URL (e.g. http://localhost:8080/api; "-" for default /api): '
        read -r input || continue
        if [[ "$input" == "-" ]]; then
          AIRPX_API_BASE_URL=""
        elif [[ -n "$input" ]]; then
          AIRPX_API_BASE_URL="$input"
        fi
        ;;
      5)
        printf 'CORS_ORIGINS comma-separated (Enter to keep, "-" for default): '
        read -r input || continue
        if [[ "$input" == "-" ]]; then
          AIRPX_CORS_ORIGINS_OVERRIDE=""
        elif [[ -n "$input" ]]; then
          AIRPX_CORS_ORIGINS_OVERRIDE="$input"
        fi
        ;;
      6)
        printf 'AUTH_BOOTSTRAP_USERNAME (Enter to keep, "-" to clear): '
        read -r input || continue
        if [[ "$input" == "-" ]]; then
          AIRPX_BOOTSTRAP_USER=""
        elif [[ -n "$input" ]]; then
          AIRPX_BOOTSTRAP_USER="$input"
        fi
        ;;
      7)
        printf 'AUTH_BOOTSTRAP_EMAIL (Enter to keep, "-" to clear): '
        read -r input || continue
        if [[ "$input" == "-" ]]; then
          AIRPX_BOOTSTRAP_EMAIL=""
        elif [[ -n "$input" ]]; then
          AIRPX_BOOTSTRAP_EMAIL="$input"
        fi
        ;;
      8)
        printf 'AUTH_BOOTSTRAP_PASSWORD (hidden; Enter to keep, "-" to clear): '
        read -rs input || continue
        printf '\n'
        if [[ "$input" == "-" ]]; then
          AIRPX_BOOTSTRAP_PASSWORD=""
        elif [[ -n "$input" ]]; then
          AIRPX_BOOTSTRAP_PASSWORD="$input"
        fi
        ;;
      r|R)
        AIRPX_ENV_FILE="$AIRPX_BACKEND_DIR/.env"
        AIRPX_BACKEND_PORT_OVERRIDE=""
        AIRPX_DEV_WEB_PORT="5173"
        AIRPX_API_BASE_URL=""
        AIRPX_CORS_ORIGINS_OVERRIDE=""
        AIRPX_BOOTSTRAP_USER=""
        AIRPX_BOOTSTRAP_EMAIL=""
        AIRPX_BOOTSTRAP_PASSWORD=""
        ok "Reset all startup variable overrides to defaults."
        ;;
      *)
        warn "Unknown option: $input"
        ;;
    esac
  done
}

tui_open_running_web() {
  local target_url=""
  if local_http_ok "$AIRPX_DEV_WEB_PORT" "" 1; then
    target_url="http://localhost:${AIRPX_DEV_WEB_PORT}"
  elif local_http_ok "$AIRPX_WEB_PORT" "" 1; then
    target_url="http://127.0.0.1:${AIRPX_WEB_PORT}"
  else
    TUI_FLASH="No web app is running yet. Press Enter to launch first."
    TUI_FLASH_KIND="warn"
    return 0
  fi

  if open_in_browser "$target_url" >/dev/null 2>&1; then
    TUI_FLASH="Opened $target_url in your browser."
    TUI_FLASH_KIND="ok"
  else
    TUI_FLASH="Could not auto-open browser — open $target_url manually."
    TUI_FLASH_KIND="warn"
  fi
}

tui_show_recent_logs() {
  local shown=false
  if docker_available_fast; then
    printf '%s=== Docker Compose Logs (last 40 lines) ===%s\n' "$_CLR_BOLD" "$_CLR_RESET"
    compose_cmd logs --tail=40 app db web || true
    shown=true
  fi
  if [[ -f "$AIRPX_RUN_DIR/backend-dev.log" ]]; then
    printf '\n%s=== Local Backend Dev Log (last 30 lines) ===%s\n' "$_CLR_BOLD" "$_CLR_RESET"
    tail -n 30 "$AIRPX_RUN_DIR/backend-dev.log" || true
    shown=true
  fi
  if [[ -f "$AIRPX_RUN_DIR/frontend-dev.log" ]]; then
    printf '\n%s=== Local Frontend Dev Log (last 30 lines) ===%s\n' "$_CLR_BOLD" "$_CLR_RESET"
    tail -n 30 "$AIRPX_RUN_DIR/frontend-dev.log" || true
    shown=true
  fi
  if [[ "$shown" == false ]]; then
    info "No Docker or local dev logs available yet."
  fi
}

# Interactive post-launch menu shown inside the TUI after a launch finishes cleanly.
# Returns 0 to go back to the TUI dashboard, or 1 to quit.
post_tui_launch_prompt() {
  local web_url=""
  if local_http_ok "$AIRPX_DEV_WEB_PORT" "" 1; then
    web_url="http://localhost:${AIRPX_DEV_WEB_PORT}"
  elif local_http_ok "$AIRPX_WEB_PORT" "" 1; then
    web_url="http://127.0.0.1:${AIRPX_WEB_PORT}"
  fi

  while true; do
    printf '\n'
    if [[ -n "$web_url" ]]; then
      printf '  %s[o]%s open web (%s)   %s[l]%s follow Docker logs   %s[Enter]%s back to launcher   %s[q]%s quit: ' \
        "$_CLR_BOLD" "$_CLR_RESET" "$web_url" "$_CLR_BOLD" "$_CLR_RESET" \
        "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET"
    else
      printf '  %s[l]%s follow Docker logs   %s[Enter]%s back to launcher   %s[q]%s quit: ' \
        "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET" "$_CLR_BOLD" "$_CLR_RESET"
    fi

    tui_read_key
    printf '\n'
    case "$TUI_KEY" in
      o|O)
        if [[ -n "$web_url" ]]; then
          open_in_browser "$web_url" || true
        else
          warn "No web app is currently running."
        fi
        ;;
      l|L)
        if docker_available_fast; then
          info "Following Docker Compose logs (press Ctrl+C to stop following)..."
          compose_cmd logs -f || true
        else
          warn "Docker Compose logs are unavailable."
        fi
        ;;
      ENTER)
        return 0
        ;;
      q|Q|EOF)
        return 1
        ;;
      *)
        warn "Press Enter to return to launcher, 'q' to quit, or 'o'/'l'."
        ;;
    esac
  done
}

run_docker_stack_once() {
  local app_port="$1"
  local api_url="http://127.0.0.1:${app_port}/api"
  local web_url="http://127.0.0.1:${AIRPX_WEB_PORT}"
  local web_api_url="${web_url}/api"

  local up_args=(up -d)
  if [[ "$BUILD" == true ]]; then
    up_args+=(--build)
  fi

  info "Starting airpx PhotoCloud via Docker Compose (db, app, web)..."
  if ! compose_cmd "${up_args[@]}"; then
    return 1
  fi

  _docker_api_ready() {
    api_health_ok "$api_url"
  }
  _docker_app_alive() {
    local status
    status="$(container_health app)"
    [[ "$status" != "exited" && "$status" != "dead" && "$status" != "unhealthy" && "$status" != "restarting" ]]
  }

  if ! wait_for_service "backend API ($api_url)" _docker_api_ready 120 _docker_app_alive; then
    return 1
  fi

  _docker_web_ready() {
    http_ok "$web_url" && api_health_ok "$web_api_url"
  }
  _docker_web_alive() {
    local status
    status="$(container_health web)"
    [[ "$status" != "exited" && "$status" != "dead" && "$status" != "restarting" ]]
  }

  wait_for_service "web frontend ($web_url)" _docker_web_ready 60 _docker_web_alive
}

launch_docker_stack() {
  check_docker_ready
  check_backend_env
  require_cmd curl "Install curl for startup health checks."

  local app_port
  app_port="$(get_app_port)"
  local api_url="http://127.0.0.1:${app_port}/api"
  local web_url="http://127.0.0.1:${AIRPX_WEB_PORT}"

  if ! run_docker_stack_once "$app_port"; then
    if offer_flyway_recovery; then
      BUILD=false
      if ! run_docker_stack_once "$app_port"; then
        show_compose_logs app web db
        die "airpx PhotoCloud still failed to start after volume reset."
      fi
    else
      show_compose_logs app web db
      die "airpx PhotoCloud failed to start. Check the logs above."
    fi
  fi

  printf '\n'
  ok "airpx PhotoCloud is up and running!"
  printf '  Web App:     %s\n' "$web_url"
  printf '  Backend API: %s\n' "$api_url"
  printf '  Stop stack:  ./launch-scripts/stop.sh\n'
  printf '  Check state: ./launch-scripts/status.sh\n'

  if [[ "$FOLLOW_LOGS" == true ]]; then
    exec docker compose --env-file "$AIRPX_ENV_FILE" -f "$AIRPX_COMPOSE_FILE" logs -f
  fi
}

launch_dev_stack() {
  check_node_ready
  require_cmd curl "Install curl for startup health checks."

  local dev_backend_port
  dev_backend_port="$(get_dev_backend_port)"
  local effective_api_url="${AIRPX_API_BASE_URL:-}"
  if [[ -z "$effective_api_url" && "$dev_backend_port" != "8080" ]]; then
    effective_api_url="http://localhost:${dev_backend_port}/api"
    info "Custom backend port ($dev_backend_port) detected: setting VITE_API_BASE_URL=$effective_api_url"
  fi

  local reuse_backend=false
  local reuse_frontend=false

  if local_api_health_ok "$dev_backend_port" 2; then
    reuse_backend=true
    ok "Reusing already-running backend API at http://localhost:${dev_backend_port}/api."
  else
    check_java_ready
    check_docker_ready
    if [[ ! -x "$AIRPX_BACKEND_DIR/mvnw" ]]; then
      die "Maven wrapper is missing or not executable: $AIRPX_BACKEND_DIR/mvnw"
    fi
    ensure_port_free "$dev_backend_port" "Quarkus dev backend"
  fi

  if local_http_ok "$AIRPX_DEV_WEB_PORT" "" 2; then
    reuse_frontend=true
    ok "Vite dev server is already running at http://localhost:${AIRPX_DEV_WEB_PORT}."
  else
    if [[ ! -f "$AIRPX_WEBAPP_DIR/package.json" ]]; then
      die "Webapp package.json not found at $AIRPX_WEBAPP_DIR/package.json"
    fi
    ensure_port_free "$AIRPX_DEV_WEB_PORT" "Vite dev server"
    if [[ ! -d "$AIRPX_WEBAPP_DIR/node_modules" ]]; then
      info "Installing webapp dependencies with 'npm ci'..."
      if ! (cd "$AIRPX_WEBAPP_DIR" && npm ci); then
        die "Failed to install webapp dependencies with 'npm ci'."
      fi
      ok "Webapp dependencies installed."
    fi
  fi

  if [[ "$reuse_backend" == true && "$reuse_frontend" == true ]]; then
    ok "Both dev services are already running."
    printf '  Web App:     http://localhost:%s\n' "$AIRPX_DEV_WEB_PORT"
    printf '  Backend API: http://localhost:%s/api\n' "$dev_backend_port"
    return 0
  fi

  ensure_run_dir
  local backend_log="$AIRPX_RUN_DIR/backend-dev.log"
  local frontend_log="$AIRPX_RUN_DIR/frontend-dev.log"
  local backend_pid=""
  local frontend_pid=""
  local cleaned_up=false

  cleanup_dev() {
    if [[ "$cleaned_up" == true ]]; then
      return 0
    fi
    cleaned_up=true
    printf '\n'
    info "Shutting down local dev services started by this session..."
    if [[ -n "$frontend_pid" ]]; then
      stop_tracked_dev_process "frontend" || terminate_process_tree_gracefully "$frontend_pid" "frontend" || true
    fi
    if [[ -n "$backend_pid" ]]; then
      stop_tracked_dev_process "backend" || terminate_process_tree_gracefully "$backend_pid" "backend" || true
    fi
  }
  trap cleanup_dev EXIT
  trap 'cleanup_dev; exit 130' INT
  trap 'cleanup_dev; exit 143' TERM

  if [[ "$reuse_backend" == false ]]; then
    build_quarkus_dev_args
    info "Starting Quarkus backend in dev mode (logs: $backend_log)..."
    (
      cd "$AIRPX_BACKEND_DIR"
      exec ./mvnw quarkus:dev ${QUARKUS_DEV_ARGS[@]+"${QUARKUS_DEV_ARGS[@]}"} </dev/null
    ) >"$backend_log" 2>&1 &
    backend_pid=$!
    save_dev_pid "backend" "$backend_pid"

    _dev_backend_ready() {
      local_api_health_ok "$dev_backend_port"
    }
    _dev_backend_alive() {
      pid_alive "$backend_pid"
    }

    if ! wait_for_service "Quarkus dev backend (http://localhost:${dev_backend_port}/api)" _dev_backend_ready 180 _dev_backend_alive; then
      warn "Last 40 lines of $backend_log:"
      tail -n 40 "$backend_log" >&2 || true
      die "Backend failed to start in dev mode."
    fi
  fi

  if [[ "$reuse_frontend" == false ]]; then
    info "Starting Vite frontend in dev mode (logs: $frontend_log)..."
    (
      cd "$AIRPX_WEBAPP_DIR"
      if [[ -n "$effective_api_url" ]]; then
        exec env VITE_API_BASE_URL="$effective_api_url" npm run dev -- --port "$AIRPX_DEV_WEB_PORT" </dev/null
      else
        exec npm run dev -- --port "$AIRPX_DEV_WEB_PORT" </dev/null
      fi
    ) >"$frontend_log" 2>&1 &
    frontend_pid=$!
    save_dev_pid "frontend" "$frontend_pid"

    _dev_frontend_ready() {
      local_http_ok "$AIRPX_DEV_WEB_PORT"
    }
    _dev_frontend_alive() {
      pid_alive "$frontend_pid"
    }

    if ! wait_for_service "Vite dev server (http://localhost:${AIRPX_DEV_WEB_PORT})" _dev_frontend_ready 45 _dev_frontend_alive; then
      warn "Last 40 lines of $frontend_log:"
      tail -n 40 "$frontend_log" >&2 || true
      die "Frontend failed to start in dev mode."
    fi
  fi

  printf '\n'
  ok "airpx PhotoCloud dev stack is running!"
  printf '  Web App:      http://localhost:%s\n' "$AIRPX_DEV_WEB_PORT"
  printf '  Backend API:  http://localhost:%s/api\n' "$dev_backend_port"
  if [[ "$reuse_backend" == false ]]; then
    printf '  Backend logs: %s\n' "$backend_log"
  fi
  if [[ "$reuse_frontend" == false ]]; then
    printf '  Webapp logs:  %s\n' "$frontend_log"
  fi
  printf '  Press Ctrl+C to stop.\n'

  while true; do
    if [[ -n "$backend_pid" ]] && ! pid_alive "$backend_pid"; then
      err "Quarkus dev backend exited unexpectedly. Last 40 lines of $backend_log:"
      tail -n 40 "$backend_log" >&2 || true
      exit 1
    fi
    if [[ -n "$frontend_pid" ]] && ! pid_alive "$frontend_pid"; then
      err "Vite dev server exited unexpectedly. Last 40 lines of $frontend_log:"
      tail -n 40 "$frontend_log" >&2 || true
      exit 1
    fi
    sleep 2
  done
}

launch_hybrid_stack() {
  local app_port
  app_port="$(get_app_port)"
  if [[ "$app_port" != "8080" && -z "${AIRPX_API_BASE_URL:-}" ]]; then
    AIRPX_API_BASE_URL="http://localhost:${app_port}/api"
    info "Custom backend port ($app_port) detected: setting VITE_API_BASE_URL=$AIRPX_API_BASE_URL"
    if [[ -z "${AIRPX_CORS_ORIGINS_OVERRIDE:-}" ]]; then
      AIRPX_CORS_ORIGINS_OVERRIDE="http://localhost:${AIRPX_DEV_WEB_PORT},http://127.0.0.1:${AIRPX_DEV_WEB_PORT},http://localhost:5173,http://127.0.0.1:5173"
    fi
  fi
  export_runtime_overrides

  local backend_args=(--docker)
  if [[ "$BUILD" == false ]]; then
    backend_args+=(--no-build)
  fi
  "$SCRIPT_DIR/launch-scripts/start-backend.sh" "${backend_args[@]}"
  "$SCRIPT_DIR/launch-scripts/start-frontend.sh" --dev
}

launch_selected_components() {
  local chosen_mode="${MODE:-docker}"
  local docker_flags=()
  if [[ "$BUILD" == false ]]; then
    docker_flags+=(--no-build)
  fi
  if [[ "$FOLLOW_LOGS" == true ]]; then
    docker_flags+=(--logs)
  fi

  # 1. Database only
  if ((SEL_DB == 1 && SEL_BACKEND == 0 && SEL_FRONTEND == 0)); then
    local db_args=()
    if [[ "$FOLLOW_LOGS" == true ]]; then
      db_args+=(--logs)
    fi
    "$SCRIPT_DIR/launch-scripts/start-db.sh" ${db_args[@]+"${db_args[@]}"}
    return 0
  fi

  # 2. Backend only
  if ((SEL_DB == 0 && SEL_BACKEND == 1 && SEL_FRONTEND == 0)); then
    if [[ "$chosen_mode" == "dev" ]]; then
      "$SCRIPT_DIR/launch-scripts/start-backend.sh" --dev
    else
      "$SCRIPT_DIR/launch-scripts/start-backend.sh" --docker ${docker_flags[@]+"${docker_flags[@]}"}
    fi
    return 0
  fi

  # 3. Frontend only
  if ((SEL_DB == 0 && SEL_BACKEND == 0 && SEL_FRONTEND == 1)); then
    if [[ "$chosen_mode" == "docker" ]]; then
      "$SCRIPT_DIR/launch-scripts/start-frontend.sh" --docker ${docker_flags[@]+"${docker_flags[@]}"}
    else
      "$SCRIPT_DIR/launch-scripts/start-frontend.sh" --dev
    fi
    return 0
  fi

  # 4. Database + Backend
  if ((SEL_DB == 1 && SEL_BACKEND == 1 && SEL_FRONTEND == 0)); then
    if [[ "$chosen_mode" == "dev" ]]; then
      info "Local Dev mode uses Quarkus Dev Services for PostgreSQL automatically."
      "$SCRIPT_DIR/launch-scripts/start-backend.sh" --dev
    else
      "$SCRIPT_DIR/launch-scripts/start-backend.sh" --docker ${docker_flags[@]+"${docker_flags[@]}"}
    fi
    return 0
  fi

  # 5. Database + Frontend
  if ((SEL_DB == 1 && SEL_BACKEND == 0 && SEL_FRONTEND == 1)); then
    "$SCRIPT_DIR/launch-scripts/start-db.sh"
    if [[ "$chosen_mode" == "docker" ]]; then
      "$SCRIPT_DIR/launch-scripts/start-frontend.sh" --docker ${docker_flags[@]+"${docker_flags[@]}"}
    else
      "$SCRIPT_DIR/launch-scripts/start-frontend.sh" --dev
    fi
    return 0
  fi

  # 6. Backend + Frontend (with or without explicit Database)
  case "$chosen_mode" in
    docker) launch_docker_stack ;;
    dev)    launch_dev_stack ;;
    hybrid) launch_hybrid_stack ;;
    *)      die "Unsupported mode: $chosen_mode" ;;
  esac
}

run_interactive_tui() {
  FROM_TUI=true
  TUI_MODE_IDX="$(mode_idx_from_name "${MODE:-docker}")"
  MODE="$(mode_name_from_idx "$TUI_MODE_IDX")"

  trap _tui_exit_trap EXIT
  trap '_tui_exit_trap; exit 130' INT
  trap '_tui_exit_trap; exit 143' TERM

  refresh_tui_statuses
  _tui_enter

  while true; do
    render_tui
    tui_read_key
    tui_handle_key "$TUI_KEY"

    case "$TUI_EVENT" in
      redraw)
        ;;
      refresh)
        TUI_FLASH="Status refreshed."
        TUI_FLASH_KIND="ok"
        refresh_tui_statuses
        ;;
      config)
        _tui_leave
        tui_configure_variables
        refresh_tui_statuses
        _tui_enter
        ;;
      open)
        tui_open_running_web
        ;;
      status)
        _tui_leave
        printf '\n'
        "$SCRIPT_DIR/launch-scripts/status.sh" || true
        _tui_pause
        refresh_tui_statuses
        _tui_enter
        ;;
      logs)
        _tui_leave
        printf '\n'
        tui_show_recent_logs
        _tui_pause
        refresh_tui_statuses
        _tui_enter
        ;;
      stop)
        _tui_leave
        printf '\n'
        "$SCRIPT_DIR/launch-scripts/stop.sh" || true
        _tui_pause
        refresh_tui_statuses
        _tui_enter
        ;;
      launch)
        _tui_leave
        printf '\n'
        export_runtime_overrides
        local rc=0
        # Run in a subshell so die/exit inside launch steps returns cleanly to the TUI
        # while keeping set -euo pipefail fully enforced inside the launch flow.
        set +e
        (
          set -euo pipefail
          launch_selected_components
        )
        rc=$?
        set -e

        if ((rc != 0 && rc != 130)); then
          warn "Launch did not complete (exit code $rc). Returning to launcher so you can check logs, stop services, or switch mode."
          _tui_pause
          refresh_tui_statuses
          _tui_enter
          continue
        fi

        if post_tui_launch_prompt; then
          refresh_tui_statuses
          _tui_enter
          continue
        fi
        exit 0
        ;;
      quit)
        _tui_leave
        exit 0
        ;;
    esac
  done
}

# Main dispatch
export_runtime_overrides

if [[ "$ACTION" == "select" ]]; then
  if ! is_interactive; then
    die "--select requires an interactive terminal. Use --components db,backend,frontend for non-interactive runs."
  fi
  run_interactive_tui
  exit 0
fi

if [[ -z "$ACTION" ]]; then
  if [[ -n "$MODE" ]]; then
    ACTION="$MODE"
  elif is_interactive; then
    run_interactive_tui
    exit 0
  else
    ACTION="docker"
  fi
fi

case "$ACTION" in
  docker)
    launch_docker_stack
    ;;
  dev)
    launch_dev_stack
    ;;
  hybrid)
    launch_hybrid_stack
    ;;
  components)
    parse_components_arg "$COMPONENTS_ARG"
    launch_selected_components
    ;;
  db)
    exec "$SCRIPT_DIR/launch-scripts/start-db.sh" ${EXTRA_ARGS[@]+"${EXTRA_ARGS[@]}"}
    ;;
  backend)
    exec "$SCRIPT_DIR/launch-scripts/start-backend.sh" ${EXTRA_ARGS[@]+"${EXTRA_ARGS[@]}"}
    ;;
  frontend)
    exec "$SCRIPT_DIR/launch-scripts/start-frontend.sh" ${EXTRA_ARGS[@]+"${EXTRA_ARGS[@]}"}
    ;;
  status)
    exec "$SCRIPT_DIR/launch-scripts/status.sh"
    ;;
  stop)
    exec "$SCRIPT_DIR/launch-scripts/stop.sh" ${EXTRA_ARGS[@]+"${EXTRA_ARGS[@]}"}
    ;;
  *)
    die "Unknown action: $ACTION"
    ;;
esac
