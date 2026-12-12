# Launch Scripts Guide

This file applies to `launch-scripts/` and the root `../launch-demo.sh`
entrypoint. Repository-level guidance in `../AGENTS.md` still applies.

## Scope and layout

- `../launch-demo.sh`: user-facing single entrypoint whose default interactive
  mode is a single-screen arrow-key TUI showing live component statuses,
  component checkboxes (Database, Backend, Frontend), mode switching
  (`Docker Compose` / `Local Dev` / `Hybrid`), startup variable configuration
  (`c`), and quick actions (open web, logs, status, refresh, stop, quit), plus
  direct CLI flags (`--docker`, `--dev`, `--hybrid`, `--select`,
  `--components`, `--db`, `--backend`, `--frontend`, `--status`, `--stop`,
  `--env-file`, `--backend-port`, `--frontend-port`, `--api-url`,
  `--cors-origins`, `--bootstrap-user`, `--bootstrap-email`).
- `lib.sh`: shared Bash helpers (repo path resolution, logging, prerequisite
  checks, safe `.env` parsing & interactive first-run generation, Docker
  Compose wrapper, Flyway mismatch detection & interactive recovery, spinner
  health polling, browser opening, and process-tree cleanup). Sourced by every
  script; not meant to run standalone.
- `start-db.sh`: standalone PostgreSQL container launcher (`db` service).
- `start-backend.sh`: standalone backend launcher (Docker Compose `db` + `app`
  or local `./mvnw quarkus:dev`).
- `start-frontend.sh`: standalone web frontend launcher (local Vite dev server
  or Docker Compose `web`).
- `status.sh`: reports Docker container states and live HTTP health for backend
  and frontend endpoints, including Flyway mismatch hints.
- `stop.sh`: stops tracked local dev processes and the Docker Compose stack.
- `README.md`: human-facing usage and troubleshooting guide.

Deployment and server auto-update scripts live separately in `../deploy/` and
are out of scope here.

## Script conventions

- Use `#!/usr/bin/env bash` and `set -euo pipefail` in every executable script.
- Keep Bash syntax compatible with Bash 3.2+ (macOS default Bash) as well as
  Linux Bash 5+: avoid associative arrays, `mapfile`, unguarded empty-array
  expansions under `set -u` (use `${arr[@]+"${arr[@]}"}`), and bare
  `[[ ... ]] && ...` short-circuits under `set -e` (use explicit `if` blocks).
- Always restore terminal state (`stty` and cursor visibility `\033[?25h`) via
  `_tui_leave` and `trap` before launching subprocesses or exiting.
- Keep all executable scripts marked `chmod +x` (`lib.sh` is sourced, not
  executed directly).
- Resolve paths relative to `BASH_SOURCE[0]` via `lib.sh` so scripts work from
  any current working directory.
- Support `-h` / `--help` on every executable script and return exit code `2`
  on invalid CLI flags.
- Fail fast with clear, actionable `[FAIL]` messages and non-zero exit codes
  when prerequisites, `.env` values, ports, or health checks fail; detect
  `restarting` containers early and print recent logs / recovery hints.
- Never source `backend/.env` directly as shell code; parse values with
  `read_env_value` from `lib.sh`.
- Never commit `.env`, credentials, tokens, PID files, or log files inside the
  repository. Store runtime dev PIDs and logs under
  `${TMPDIR:-/tmp}/airpx-photocloud-$(id -u)` (`chmod 700`).
- Never delete Docker volumes (`docker compose down -v`) unless the user
  explicitly passes `--volumes` or explicitly confirms an interactive reset
  prompt.

## Keeping scripts in sync

When changing services, ports, or environment variables elsewhere in the repo,
update these scripts and `README.md` if affected:

- `../backend/docker-compose.yml` (service names `db`, `app`, `web`, ports
  `APP_PORT`/8080 and `8081`)
- `../backend/.env.example` (required `POSTGRES_*` and `DB_*` variables)
- `../backend/src/main/java/at/airpx/api/StatusResource.java` (`GET /api`
  health response `{"status":"up"}`)
- `../webapp/package.json` and `../webapp/vite.config.js` (Vite dev port `5173`
  and `/api` proxy target `http://localhost:8080`)

## Verification

Run before finishing any edit to the launch scripts:

```sh
bash -n launch-demo.sh launch-scripts/*.sh
./launch-demo.sh --help
./launch-scripts/start-db.sh --help
./launch-scripts/start-backend.sh --help
./launch-scripts/start-frontend.sh --help
./launch-scripts/status.sh --help
./launch-scripts/stop.sh --help
git diff --check
```

If `shellcheck` is available, also run `shellcheck launch-demo.sh launch-scripts/*.sh`.
