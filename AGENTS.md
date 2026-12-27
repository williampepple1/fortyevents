# Forty Events project

This repository implements the Forty Events event-planning website. Read README.md for the project brief, verified Instagram content, local setup, admin credentials, AWS infrastructure, known blockers and handoff status. Keep application files in this repository.

Use TypeScript, Next.js App Router, Tailwind CSS and Node.js. Production storage is AWS DynamoDB, and portfolio media is stored in S3. AWS deployments must target the personal profile. The Next.js frontend is deployed with the Vercel CLI. Do not claim a deployment exists without verifying its URL and APIs. Do not invent client work, testimonials, analytics or contact details. Keep secrets, enquiry data and heavy media files out of Git and logs.

Run npm run typecheck, npm test and npm run build for application changes. Local API verification uses npm run test:integration against a running localhost server. AWS infrastructure is managed with Terraform in `infra/` and applied with the AWS CLI profile `personal`. See README.md before attempting infrastructure work.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Portfolio collection status

The 27 December 2026 Instagram portfolio collections of 34 photos and 17 additional photos have been uploaded to the existing S3 bucket and published on https://fortyevents.com/portfolio. Keep photo binaries out of Git. README.md records collection, upload and live gallery checks.
