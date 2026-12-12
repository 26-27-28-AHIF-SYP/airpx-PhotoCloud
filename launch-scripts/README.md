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
```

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
| [`../launch-demo.sh`](../launch-demo.sh) | Main launcher with single-screen interactive TUI & CLI flags | `--docker`, `--dev`, `--hybrid`, `--select`, `--components LIST`, `--db`, `--backend`, `--frontend`, `--status`, `--stop`, `--no-build`, `--logs` |
| [`start-db.sh`](start-db.sh) | Start only the PostgreSQL container (`db`) | `--logs` |
| [`start-backend.sh`](start-backend.sh) | Start the backend (`db` + `app` in Docker, or Quarkus dev locally) | `--docker`, `--dev`, `--no-build`, `--logs` |
| [`start-frontend.sh`](start-frontend.sh) | Start the web frontend (Vite dev server or Docker `web` container) | `--dev`, `--docker`, `--install`, `--no-build`, `--logs` |
| [`status.sh`](status.sh) | Check container health and HTTP endpoints | `-h`, `--help` |
| [`stop.sh`](stop.sh) | Stop Docker Compose containers and tracked local dev processes | `--volumes` (deletes DB & photo volumes!) |
| [`lib.sh`](lib.sh) | Shared helper functions sourced by the other scripts | *(not invoked directly)* |

Pass `-h` or `--help` to any executable script for usage details.

## Default URLs

| Mode | Web App | Backend API |
| --- | --- | --- |
| Docker Compose (`--docker`) | `http://127.0.0.1:8081` | `http://127.0.0.1:8080/api` (or `APP_PORT` in `backend/.env`) |
| Local Dev (`--dev`) | `http://localhost:5173` | `http://localhost:8080/api` |
| Hybrid (`--hybrid`) | `http://localhost:5173` | `http://127.0.0.1:8080/api` *(keep `APP_PORT=8080` so Vite's `/api` proxy matches)* |

## Failure feedback and self-healing

All scripts validate prerequisites before starting and verify health with live
progress feedback after startup, exiting with a non-zero status code and
actionable guidance if anything fails:

- **Missing tools or stopped Docker daemon:** reports which tool is missing or
  whether the Docker daemon is unreachable.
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
