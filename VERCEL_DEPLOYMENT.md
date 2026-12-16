# Vercel deployment plan

This repository is configured for a two-service Vercel deployment:

- `frontend`: public Next.js application at the site root.
- `backend`: private FastAPI service, reachable by the frontend through a Vercel service binding.
- `refund-agent`: intentionally excluded from this Vercel project. It remains in the repository and can be deployed independently later.

## Request flow

The browser calls same-origin paths such as `/api/customers`, `/api/metrics`, `/api/logs`, `/api/refund`, and `/api/chat`.

The Next.js catch-all route at `frontend/app/api/[...path]/route.ts` forwards those requests server-side to the private FastAPI service using the runtime-injected `BACKEND_URL` binding. The proxy allowlists only `GET /customers`, `GET /metrics`, `GET /logs`, `POST /refund`, and `POST /chat`; administrative endpoints such as `/seed` are not exposed. The backend has no public rewrite.

## Vercel service configuration

Before the first deployment, set the Vercel project's Framework Preset to **Services** in Project Settings → Build & Deployment. Vercel only applies the `services` configuration when this project-level framework setting is enabled.

The repository-root `vercel.json` declares the `backend` service with ASGI entrypoint `app.main:app`, declares the `frontend` service, binds `frontend` to `backend` as `BACKEND_URL`, and routes public requests to `frontend`.

Do not manually create a Vercel environment variable named `BACKEND_URL`; Vercel injects it from the service binding. Configure the backend's required secrets (including `OPENAI_API_KEY`) and the managed database `DATABASE_URL` in the backend service's environment.

## Local development

Start FastAPI on port 8000, then start Next.js from the `frontend` directory. For ordinary local Next.js development, set `BACKEND_URL=http://localhost:8000` in `frontend/.env.local`. For local multi-service development, use `vercel dev` after configuring the Vercel project.

Docker Compose sets `BACKEND_URL=http://backend:8000` for the frontend container.

## Frontend security baseline

The frontend is pinned to Next.js `15.5.31`, the patched 15.x release available for the December 2026 security update. Keep the framework on a patched supported release before production deployments.

## Important production data warning

The backend defaults to SQLite (`sqlite:///./workpodd_refunds.db`) for local development. Vercel's serverless filesystem is not durable shared storage, so configure a managed persistent PostgreSQL database before using this deployment for real customer/refund data. The database engine now applies SQLite-only connection arguments conditionally and the PostgreSQL driver is included. Set the backend service's `DATABASE_URL` to the connection string supplied by your database provider; do not commit credentials to Git.

## Deployment status

This configuration is prepared on a review branch only. No Vercel deployment has been started.
