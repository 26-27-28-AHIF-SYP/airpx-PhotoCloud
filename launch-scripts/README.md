# airpx PhotoCloud Launch Scripts

Startup and management scripts for launching airpx PhotoCloud with a single
command or starting individual components on Linux, macOS, and Windows
(WSL / Git Bash).

## Quick start

From the repository root, run:

```sh
./launch-demo.sh
```

Running `./launch-demo.sh` in an interactive terminal opens the single-screen
launcher dashboard showing live status badges for **Database**, **Backend**,
and **Frontend**:

- **`↑` / `↓`** (or `j` / `k`): move selection cursor
- **`Space`** or **`1`–`3`**: toggle individual components `[x]` / `[ ]`
- **`←` / `→`** or **`Tab` / `m`**: switch mode (**Docker Compose**, **Local Dev**, or **Hybrid**)
- **`a` / `n`**: select all / none
- **`c`**: configure startup variables (`.env` file, ports, API URL, CORS origins, bootstrap account)
- **`Enter`**: launch the selected components in the active mode
- **`o`**: open the running web app in your browser
- **`l`**: view recent container/dev logs
- **`s`**: show detailed health status
- **`r`**: refresh live status badges
- **`x`**: stop running services
- **`q`**: quit

For direct non-interactive one-command launches:

```sh
# Full product via Docker Compose (PostgreSQL + Quarkus + Nginx/React)
./launch-demo.sh --docker

# Full product in local development mode (Quarkus Dev + Vite Dev)
./launch-demo.sh --dev

# Hybrid mode (Docker db + backend with local Vite dev server)
./launch-demo.sh --hybrid

# Pick specific components non-interactively
./launch-demo.sh --components db,backend --docker
./launch-demo.sh --components frontend --dev

# Override startup variables individually
./launch-demo.sh --dev --backend-port 8090 --frontend-port 3000
./launch-demo.sh --docker --env-file /path/to/.env --backend-port 8085
./launch-scripts/start-frontend.sh --dev --port 3000 --api-url http://localhost:8090/api
```

## Startup variable options

All scripts support overriding runtime variables per launch without permanently
editing tracked files or `backend/.env`:

| Option | Underlying variable | Applies to |
| --- | --- | --- |
| `--env-file PATH` | `AIRPX_ENV_FILE` (default `backend/.env`) | Docker Compose (`launch-demo.sh`, `start-db.sh`, `start-backend.sh`, `start-frontend.sh`, `status.sh`, `stop.sh`) |
| `--backend-port N` (or `--port N` in `start-backend.sh`) | `APP_PORT` (Docker) / `quarkus.http.port` (Quarkus dev) | `launch-demo.sh`, `start-backend.sh`, `status.sh` |
| `--frontend-port N` (or `--port N` in `start-frontend.sh`) | `VITE_PORT` (default `5173`) | `launch-demo.sh`, `start-frontend.sh`, `status.sh` |
| `--api-url URL` | `VITE_API_BASE_URL` (default `/api`) | `launch-demo.sh`, `start-frontend.sh` |
| `--cors-origins LIST` | `CORS_ORIGINS` / `quarkus.http.cors.origins` | `launch-demo.sh`, `start-backend.sh` |
| `--bootstrap-user USER` | `AUTH_BOOTSTRAP_USERNAME` | `launch-demo.sh`, `start-backend.sh` |
| `--bootstrap-email EMAIL` | `AUTH_BOOTSTRAP_EMAIL` | `launch-demo.sh`, `start-backend.sh` |

> **Passwords:** Set `AUTH_BOOTSTRAP_PASSWORD` via `backend/.env`, environment
> variable, or the interactive **`c` config** screen in `./launch-demo.sh`
> (hidden input) rather than passing plaintext passwords as CLI flags.

## Prerequisites

### Docker Compose mode (`--docker` / `--hybrid` / `start-db.sh`)
- Docker Engine / Docker Desktop with Docker Compose v2 (`docker compose`)
- `curl` (used for startup health checks)
- `backend/.env` configured from [`backend/.env.example`](../backend/.env.example).
  In interactive mode, if `backend/.env` is missing, the launcher offers to
  create it automatically with generated random local passwords (`chmod 600`).
  For manual setup:

```sh
cp backend/.env.example backend/.env
# Replace CHANGE_ME values.
# POSTGRES_DB / POSTGRES_USER / POSTGRES_PASSWORD must match DB_NAME / DB_USER / DB_PASSWORD.
```

### Local development mode (`--dev`)
- Java 21 (JDK 21) and Docker (Quarkus Dev Services starts an ephemeral PostgreSQL container automatically)
- Node.js and `npm` (for `webapp/`)
- `curl`

## Available scripts

| Script | Purpose | Key options |
| --- | --- | --- |
| [`../launch-demo.sh`](../launch-demo.sh) | Main launcher with single-screen interactive TUI & CLI flags | `--docker`, `--dev`, `--hybrid`, `--select`, `--components LIST`, `--db`, `--backend`, `--frontend`, `--status`, `--stop`, `--env-file`, `--backend-port`, `--frontend-port`, `--api-url`, `--cors-origins`, `--bootstrap-user`, `--bootstrap-email`, `--no-build`, `--logs` |
| [`start-db.sh`](start-db.sh) | Start only the PostgreSQL container (`db`) | `--env-file`, `--logs` |
| [`start-backend.sh`](start-backend.sh) | Start the backend (`db` + `app` in Docker, or Quarkus dev locally) | `--docker`, `--dev`, `--env-file`, `--port`, `--cors-origins`, `--bootstrap-user`, `--bootstrap-email`, `--no-build`, `--logs` |
| [`start-frontend.sh`](start-frontend.sh) | Start the web frontend (Vite dev server or Docker `web` container) | `--dev`, `--docker`, `--port`, `--api-url`, `--env-file`, `--install`, `--no-build`, `--logs` |
| [`status.sh`](status.sh) | Check container health and HTTP endpoints | `--env-file`, `--backend-port`, `--frontend-port` |
| [`stop.sh`](stop.sh) | Stop Docker Compose containers and tracked local dev processes | `--env-file`, `--volumes` (deletes DB & photo volumes!) |
| [`lib.sh`](lib.sh) | Shared helper functions sourced by the other scripts | *(not invoked directly)* |

Pass `-h` or `--help` to any executable script for usage details.

## Default URLs

| Mode | Web App | Backend API |
| --- | --- | --- |
| Docker Compose (`--docker`) | `http://127.0.0.1:8081` | `http://127.0.0.1:8080/api` (or `APP_PORT` / `--backend-port`) |
| Local Dev (`--dev`) | `http://localhost:5173` (or `--frontend-port`) | `http://localhost:8080/api` (or `--backend-port`) |
| Hybrid (`--hybrid`) | `http://localhost:5173` (or `--frontend-port`) | `http://127.0.0.1:8080/api` (or `APP_PORT` / `--backend-port`) |

## Failure feedback and self-healing

All scripts validate prerequisites before starting and verify health with live
progress feedback after startup, exiting with a non-zero status code and
actionable guidance if anything fails:

- **Missing tools or stopped Docker daemon:** reports which tool is missing or
  whether the Docker daemon is unreachable.
- **Invalid startup options:** validates port ranges (`1`–`65535`) and required
  option arguments, exiting with code `2` and usage help.
- **Missing or invalid `backend/.env`:** interactively offers to generate a
  local `.env` from `backend/.env.example`, or reports missing / mismatched
  `POSTGRES_*` and `DB_*` credentials.
- **Flyway migration mismatch (`FlywayValidateException`):** detects when the
  existing local Postgres Docker volume contains migrations from another branch,
  prints a plain-English diagnosis, and interactively offers to reset local
  Docker volumes and retry (or points to `./launch-scripts/stop.sh --volumes`
  in non-interactive runs).
- **Crash-loop detection & logs:** fails fast if a container enters
  `restarting` / `unhealthy` / `exited` state and shows recent logs instead of
  waiting out the full timeout.
- **Already-running services:** detects healthy services on target ports/containers
  and reuses or reports them cleanly instead of failing with opaque port errors.
- **Dev mode log files (`./launch-demo.sh --dev`):** saved to
  `${TMPDIR:-/tmp}/airpx-photocloud-$(id -u)/backend-dev.log` and
  `frontend-dev.log`. Standalone `start-backend.sh --dev`, `start-frontend.sh --dev`,
  and `--hybrid` stream logs directly to your terminal.
- **Safe shutdown:** `./launch-scripts/stop.sh` preserves PostgreSQL and photo
  Docker volumes by default; `--volumes` must be passed explicitly to wipe data.
