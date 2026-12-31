# CloudOps Dashboard

A containerized cloud operations dashboard for monitoring application health, API performance, and Docker container metrics.

## Project Overview

CloudOps Dashboard provides a central interface for viewing application and infrastructure monitoring information.

The project is currently designed to run locally using Docker Compose.

## Technology Stack

- **Frontend:** React, Vite, Nginx
- **Backend:** Node.js 24, Express
- **Database:** PostgreSQL 17
- **Containerization:** Docker and Docker Compose
- **Monitoring:** Application metrics and Docker container metrics
- **Testing:** Node.js test runner and frontend linting

## Architecture

The application consists of three main services:

1. **Frontend:** Provides the dashboard interface and serves the built application through Nginx.
2. **Backend:** Provides API endpoints, application health checks, request logging, and metrics.
3. **Database:** Stores application data using PostgreSQL.

A separate Python collector gathers Docker container metrics and writes them to `runtime/containers.json`.

## Running the Project Locally

### Requirements

- Docker Desktop
- Docker Compose
- Git

### Start the application

From the project root directory, run:

```bash
docker compose up -d --build
```

### Access the dashboard

Open:

http://localhost:8080

### Check service status

```bash
docker compose ps
```

### View service logs

```bash
docker compose logs -f
```

Press `Ctrl + C` to stop following the logs. This does not stop the containers.

### Stop the application

```bash
docker compose down
```

**Important:** Do not use `docker compose down -v` because it deletes the database volume and its stored data.

## Monitoring Features

- Backend health checks
- Database connectivity checks
- API request logging
- Request IDs
- Application metrics endpoint
- Docker container metrics collection
- Frontend metrics refresh

## API Endpoints

- `/health` — Backend health check
- `/api/health` — API health check
- `/api/health/database` — Database connectivity check
- `/metrics` — Application metrics

## Security

The application uses container security controls including:

- Non-root container users
- Read-only root filesystems
- Dropped Linux capabilities
- No-new-privileges security option
- Restricted database host port binding
- No Docker socket mounted inside application containers

## Testing

Backend tests are located in the `backend` directory.

Frontend checks include linting and production builds.

## Future Improvements

- AWS deployment
- CloudWatch integration
- Additional cloud infrastructure monitoring
- Enhanced dashboard visualizations

## Author

CloudOps Dashboard — Cloud Engineering Project.