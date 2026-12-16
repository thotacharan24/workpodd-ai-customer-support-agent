# Vercel deployment plan

This repository is configured for a two-service Vercel deployment:

- `frontend`: public Next.js application at the site root.
- `backend`: private FastAPI service, reachable by the frontend through a Vercel service binding.
- `refund-agent`: intentionally excluded from this Vercel project. It remains in the repository and can be deployed independently later.

## Request flow

The browser calls same-origin paths such as `/api/customers`, `/api/metrics`, `/api/logs`, `/api/refund`, and `/api/chat`.

The Next.js catch-all route at `frontend/app/api/[...path]/route.ts` forwards those requests server-side to the private FastAPI service using the runtime-injected `BACKEND_URL` binding. The backend has no public rewrite.

## Vercel service configuration

The repository-root `vercel.json` declares the `backend` service with ASGI entrypoint `app.main:app`, declares the `frontend` service, binds `frontend` to `backend` as `BACKEND_URL`, and routes public requests to `frontend`.

Do not manually create a Vercel environment variable named `BACKEND_URL`; Vercel injects it from the service binding. Configure the backend's required secrets (including `OPENAI_API_KEY`) in the appropriate Vercel environment for the backend service.

## Local development

Start FastAPI on port 8000, then start Next.js from the `frontend` directory. For ordinary local Next.js development, set `BACKEND_URL=http://localhost:8000` in `frontend/.env.local`. For local multi-service development, use `vercel dev` after configuring the Vercel project.

Docker Compose sets `BACKEND_URL=http://backend:8000` for the frontend container.

## Important production data warning

The current backend defaults to SQLite (`sqlite:///./workpodd_refunds.db`). A serverless deployment's local filesystem should not be treated as durable shared storage. Before using this deployment for real customer/refund data, move the database to a managed persistent database and verify the backend database engine configuration supports that database. The current backend database module always supplies SQLite-specific `check_same_thread` connection arguments, so that code also needs adjustment before switching to PostgreSQL.

## Deployment status

This configuration is prepared on a review branch only. No Vercel deployment has been started.
