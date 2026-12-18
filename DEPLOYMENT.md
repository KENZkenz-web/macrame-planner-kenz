# Deployment and environment setup

## Required environment variables

The app uses these variables at runtime. Keep them configured in the Vercel project for **Production**, **Preview**, and **Development**:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon PostgreSQL connection used by Better Auth and planner records. |
| `BETTER_AUTH_SECRET` | Better Auth session signing secret; use a unique random value of at least 32 characters. |
| `BLOB_READ_WRITE_TOKEN` | Private Vercel Blob storage for journal photos. |

The connected Vercel project currently has all three variables in the three environments. Do not copy their values into source control, deployment logs, or this document. Manage them in the project’s Vercel environment-variable settings.

## Storage and privacy

Planner records are scoped to the signed-in Better Auth user. Journal photos are stored in a private Blob store; the app serves each image through an authenticated route. The Neon schema includes Better Auth tables, task/category tables, journal entry/page/element/media/tag tables, and monthly album records.

The website itself is publicly reachable. Personal planner data and photos remain behind account sign-in and per-user authorization.

## Build and deploy

- Package manager: `pnpm` (lockfile: `pnpm-lock.yaml`).
- Build command: `pnpm run build`.
- The Vercel project uses the repository root as its application root.

Create an account from the sign-in screen to begin using the planner. Never place secret values in client-side variables such as `NEXT_PUBLIC_*`.
