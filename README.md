# Docker MCP Server

An MCP server (stdio) to manage Docker containers and images, and to build images from
microservices and frontend apps. It drives the local `docker` CLI (no shell involved), so
Docker must be installed and the daemon running.

## Setup

```bash
npm install
cp .env.example .env   # all variables are optional
npm run inspect        # try it in the MCP Inspector
```

## Claude Code

```bash
claude mcp add docker -- npx tsx --tsconfig /abs/path/docker-mcp/tsconfig.json --env-file=/abs/path/docker-mcp/.env /abs/path/docker-mcp/src/index.ts
```

`--tsconfig` is required: the sources import `@/…` aliases, and without it `tsx` looks for `tsconfig.json` in the folder the client starts from.

## Tools

| Group | Tools |
|-------|-------|
| Containers | `list-containers`, `run-container`, `start-container`, `stop-container`, `restart-container`, `remove-container`, `container-logs`, `inspect-container`, `exec-in-container`, `container-stats` |
| Images | `list-images`, `pull-image`, `remove-image`, `tag-image`, `push-image`, `build-image` |
| Dockerfiles | `generate-dockerfile` (node service, frontend SPA + nginx, Spring Boot/Maven, Python service) |

Typical flow for an app: `generate-dockerfile` -> review -> `build-image` -> `run-container`.

## Environment

| Variable | Purpose |
|----------|---------|
| `DOCKER_BIN` | Path to the docker binary (default: `docker` from PATH) |
| `DOCKER_HOST` | Non-default socket or remote daemon |
| `DOCKER_BUILD_ROOT` | Confine `build-image` / `generate-dockerfile` to this directory (recommended) |

**Warning:** this gives the MCP client the full power of your Docker daemon (including
`exec-in-container`, volume mounts and `remove-container --force`). Set `DOCKER_BUILD_ROOT`
and review before approving destructive calls. Docker Compose is not covered.

## License

[ISC](LICENSE)
