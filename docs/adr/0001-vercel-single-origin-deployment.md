# 1. Single-origin deployment on Vercel

Status: accepted

We moved the Express backend from a standalone Render service into Vercel serverless functions alongside the Vite frontend under a single deployment. Render's free tier spins down after 15 minutes of inactivity (~1-minute cold starts) and caps workspaces at 750 instance hours per month, requiring brittle external cron pings; since RepoXplain's backend is completely stateless (no database, WebSockets, or background jobs), Vercel's same-origin `/api/*` serverless routing eliminates cold-sleep workarounds, cross-origin configuration, and separate `VITE_API_URL` environment wiring while staying within Vercel Hobby's 300-second Fluid Compute limit.

## Consequences

- The backend must remain stateless across requests (no in-memory caching or persistent sockets); response caching belongs in HTTP cache headers or client storage.
- Local development continues to run `server` via `app.listen()`, guarded so production Vercel invocations export the Express `app` without binding a port.
