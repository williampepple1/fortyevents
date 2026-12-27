# Forty Events

A complete event-planner website for **Forty Events**, built in TypeScript with Next.js App Router, React, Tailwind CSS and Node.js. The Next.js frontend is deployed on Vercel. Production data and media live on AWS in `eu-west-1` with profile `personal`: DynamoDB for enquiries and analytics, and an S3 bucket for portfolio photos. Infrastructure is managed with Terraform.

## Project brief — start here, next agent

The owner asked for a beautiful website showcasing Forty Events’ real work, an admin page for monitoring visits and enquiries, AWS deployment using the personal profile, and a README explaining the project for future agents. Preserve this scope and the existing green-and-ivory editorial design.

Business source: https://www.instagram.com/fortyevents__/
Verified WhatsApp link from the profile: https://wa.me/message/KQDFWXS3NE4YM1
Sister ushering page: https://www.instagram.com/fortyevents_ushers/

On 27 December 2026, the user explicitly authorised using the Instagram portfolio and offered to log in. The connected browser was already signed in. Visible profile details and post captions were reviewed; selected cover photos were downloaded and stored in `public/media`. These are real portfolio images, not stock imagery. Credits and original post links are retained in `src/lib/content.ts` and `public/media/sources.json`. Some are reel cover frames and collages; original full-resolution client photos would improve the gallery further. Do not download or add reel music.

The visible profile described event planning, coordination, décor, corporate, weddings and social events. Verified examples include Tolu & Gbenga’s wedding, the Unilag Alumni 55th Anniversary Awards & Recognition Dinner, and a proposal setup. Marketing copy is newly written; no fabricated reviews, client counts, awards, pricing, addresses, email addresses or phone numbers were added. The official logo and icon live in `public/brand` and are used on the site and as the installable app icon.

## Current delivery status

- Public website, portfolio, privacy page, enquiry backend and protected admin dashboard implemented.
- Local development credentials generated in ignored files; see Local admin below.
- Live website: https://fortyevents.vercel.app
- Admin sign-in: https://fortyevents.vercel.app/admin
- AWS account `628711466156`, region `eu-west-1`, profile `personal`
- DynamoDB table: `fortyevents-data`
- Media bucket: `fortyevents-media-628711466156`
- Media origin: https://fortyevents-media-628711466156.s3.eu-west-1.amazonaws.com
- Verified on 27 December 2026: the site is hosted on the Vercel team `williampepple1s-projects`. Homepage returns 200, the brand logo loads, photos load from the S3 origin, `/admin` redirects to login, and unauthenticated `GET /api/admin/overview` returns 401.
- CloudFront was not used. This AWS account cannot create CloudFront distributions until AWS verifies the account. The frontend is on Vercel and portfolio photos are served from S3.
- Portfolio image binaries stay in local `public/media` for development and are gitignored. They are not on GitHub.
- Production admin password is in ignored `.local/production-admin-password.txt`. Do not commit it.
- Source is versioned in Git. Portfolio image binaries remain gitignored and are served from S3 in production.

## Features

### Public site

- Responsive green, sage and ivory design, serif typography, photography and the official brand logo.
- Homepage with introduction, services, featured portfolio, process and enquiry form.
- `/portfolio`: category filters, story details, credits and original Instagram links.
- WhatsApp and Instagram contact links from the verified profile.
- Event enquiry fields: name, email, phone, event type, date, guest count, location, optional budget and a message.
- Browser and server-side validation, honeypot and shared rate limits.
- Confirmation on successful submission; explicit errors for failed requests.
- Privacy notice, opt-in anonymous page-view analytics, persistent preferences.
- Metadata, Open Graph tags, sitemap, robots rules, custom 404 and error page.
- Installable PWA: web app manifest, home-screen icons, service worker and install prompt.
- Keyboard focus styles, skip navigation, labelled fields and reduced-motion support.

### Admin desk

Visit `/admin` (redirects to `/admin/login` until authenticated).

- Real 30-day page-view chart and counts. Counts represent consented page views, **not unique visitors**.
- Total and new enquiries, pipeline counts and recent conversations.
- Search/filter enquiries; inspect contact and event details.
- Move enquiries through **New → Contacted → Booked → Closed**.
- Reply via the administrator’s email application.
- Export filtered enquiries to CSV with spreadsheet formula neutralisation.
- Permanently delete enquiries with an explicit confirmation.
- Add, edit, feature and remove portfolio stories. Use permanent HTTPS image URLs or files under `public/media`.
- No example visitor counts or fake enquiries in the dashboard.

## Run locally

Requirements: Node.js 22+ (development was checked with Node 24), npm, Git. AWS is optional for local development.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run admin:password
```

Paste the resulting `ADMIN_PASSWORD_HASH=...` line into `.env.local`. Generate a session secret:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Set `SESSION_SECRET` to that value and `SITE_URL=http://localhost:3000`.

```powershell
npm run dev
```

Open http://localhost:3000 and http://localhost:3000/admin.

If npm cannot access its default cache in this managed environment, use `npm ci --cache .npm-cache`. That directory is ignored by Git.

### Local admin already prepared in this checkout

An ignored `.env.local` and a random temporary local password in `.local/admin-password.txt` were created to verify the site. The password is only for local review. Read that file privately to sign in, or replace the hash with your own using `npm run admin:password`. Do not commit those files or reuse the local password/secret in production. Rotation of `SESSION_SECRET` invalidates every existing session.

Without `DYNAMODB_TABLE`, development stores data in ignored `.local/data.json`. That file uses serialized, atomic writes within one Node process. It is for development only. Production fails closed without a DynamoDB table; never enable `ALLOW_LOCAL_DATA` on AWS.

## Verification

```powershell
npm run typecheck
npm test
npm run build
npm run test:integration
# Linux / WSL deployment-bundle check:
npm run build:aws
```

The integration test requires a running local server, the temporary password file and `.env.local`. It creates test records and deletes them afterwards. Do not run it against production.

A production build can be previewed with `npm start` after setting a real DynamoDB table. For an explicitly local, single-process production preview only, `ALLOW_LOCAL_DATA=1` allows the development store.

The workflow at `.github/workflows/verify.yml` runs TypeScript, security tests and the Next.js production build on Ubuntu when pushed or manually triggered.

Security tests cover password verification, signed session integrity and expiry, origin checks, enquiry validation and safe portfolio URLs. Integration checks cover authentication, access control, enquiry persistence, status updates, portfolio CRUD and analytics.

## Deploy to Vercel and AWS personal

The Next.js app, including API routes, is hosted on Vercel. DynamoDB stores enquiries, portfolio overrides, analytics and rate limits. Portfolio photos are uploaded to S3 and served from the bucket HTTPS endpoint. Vercel functions assume an IAM role with OIDC; they do not use long-lived AWS access keys. AWS usage, logs, storage, backups and data transfer can incur charges. CloudFront remains unavailable until AWS verifies this account.

Portfolio image binaries in `public/media` are gitignored. Keep `public/media/sources.json` for provenance. Do not push the photo files to GitHub.

### 1. Make the profile available

Verify:

```powershell
aws configure list-profiles
aws sts get-caller-identity --profile personal
```

Check the returned account is the intended personal account. Terraform and media uploads use profile `personal` in `eu-west-1`.

### 2. Prepare separate production credentials

Run `npm run admin:password` for a strong new production password, and generate a separate random session secret as above.

Create ignored `.env.production.local`:

```dotenv
ADMIN_PASSWORD_HASH=the-generated-salt:the-generated-hash
SESSION_SECRET=a-new-random-secret-at-least-48-characters-long
# Optional after assigning a custom domain:
# SITE_URL=https://your-domain.example
```

Keep the actual password in the owner’s password manager. This implementation is a single-owner admin desk with no self-service password recovery or MFA. Password reset is an operator action: set a new hash and rotate the session secret, then redeploy.

### 3. Deploy

From the project root:

```powershell
npm run deploy
```

The deployment wrapper:
1. Checks `personal` with STS before provisioning.
2. Applies the Terraform stack in `infra/`.
3. Uploads local portfolio photos to S3 with the AWS CLI.
4. Sets Vercel production environment variables, including the DynamoDB table, media origin and OIDC role.
5. Deploys the Next.js app with the Vercel CLI.
6. Prints the public and admin URLs and writes an ignored deployment receipt.

Manual equivalents:

```powershell
terraform -chdir=infra init
terraform -chdir=infra apply
npm run media:upload
vercel deploy --prod --scope williampepple1s-projects --project fortyevents
```

### 4. Smoke test production

- Homepage, photos, portfolio filters and detail dialogs load over HTTPS.
- Photo requests resolve to the S3 media origin, not GitHub or the Vercel filesystem.
- `/admin` redirects to sign-in and rejects an incorrect password.
- Unauthenticated `GET /api/admin/overview` returns 401.
- Submit one clearly identified test enquiry, find it in admin, update its status and delete it.
- Accept analytics, load a public page, and confirm a count appears in the dashboard.
- Add/edit/remove one temporary portfolio story.
- Sign out and confirm admin access is blocked.
- Record the verified production URL and AWS account/region in this README without credentials.

### Custom domain

No domain was supplied. The default is the Vercel HTTPS URL. When a domain is chosen, add it in Vercel, set `SITE_URL` to the matching HTTPS origin and redeploy. Keep one canonical origin. Update sitemap/Open Graph metadata and verify forms after the domain change.

## Architecture and files

| Path | Purpose |
| --- | --- |
| `src/app/page.tsx` | Homepage |
| `src/app/portfolio/page.tsx` | Full portfolio |
| `src/app/privacy/page.tsx` | Privacy notice |
| `src/app/admin/` | Protected server-side admin entry points and login |
| `src/app/api/[...path]/route.ts` | Node.js API routes |
| `src/components/dashboard.tsx` | Admin UI, filters, chart, CRUD and CSV |
| `src/components/enquiry-form.tsx` | Public enquiry form |
| `src/components/analytics.tsx` | Consent preferences and page-view tracking |
| `src/components/portfolio.tsx` | Filters and portfolio dialogs |
| `src/app/globals.css` | Tailwind import and responsive design system |
| `src/lib/content.ts` | Verified contact links, service copy and default portfolio |
| `src/lib/validation.ts` | Shared Zod validation |
| `src/lib/db.ts` | DynamoDB and local development persistence |
| `src/lib/auth.ts` | Password checks, session signing and origin validation |
| `public/media/` | Local portfolio photos and provenance. Image binaries are gitignored |
| `infra/` | Terraform for DynamoDB, S3 media and Vercel OIDC |
| `scripts/deploy.mjs` | Profile check, Terraform, media upload and Vercel deployment wrapper |
| `scripts/upload-media.mjs` | AWS CLI upload of portfolio photos to S3 |
| `scripts/password.mjs` | Hidden-input password hash generator |
| `tests/` | Security and integration checks |

### API

All mutations require an exact matching `Origin` header for `SITE_URL`. Admin APIs additionally require an HTTP-only, SameSite=Strict session cookie. Production cookies are Secure.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/login` | Rate-limited owner sign-in |
| POST | `/api/logout` | Clear session cookie |
| POST | `/api/enquiries` | Validate and save an enquiry |
| POST | `/api/visits` | Record a consented public-page view |
| GET | `/api/admin/overview` | Enquiries, page counts and portfolio |
| PATCH | `/api/admin/enquiries` | Change enquiry status |
| DELETE | `/api/admin/enquiries` | Delete an enquiry |
| PUT | `/api/admin/projects` | Create/update a portfolio story |
| DELETE | `/api/admin/projects` | Hide/remove a portfolio story |

Private API responses use `Cache-Control: no-store`. Session lifetime is eight hours. Login limits are shared across the site (15 attempts / 15 minutes), enquiries are limited to 100 / hour, and analytics to 3,000 / hour. These conservative shared limits avoid storing IP addresses; add a managed edge bot-control solution if traffic grows.

### DynamoDB records

One table, string partition key `pk`, string sort key `sk`.

| pk | sk | Data |
| --- | --- | --- |
| ENQUIRY | UUID | Contact details, event details, consent, status, createdAt |
| PROJECT | story slug | Portfolio overrides or deleted tombstone |
| VISITS | YYYY-MM-DD#path | Atomic page-view count, TTL |
| RATE | operation#time-bucket | Atomic request counter, TTL |

Default projects come from version-controlled content. DynamoDB overrides merge by ID. A tombstone hides a default story without it reappearing on the next request. An empty gallery stays empty after all defaults are removed.

Queries follow DynamoDB pagination. This initial small-business dashboard loads all enquiries at once; add cursor pagination and date/status indexes for large volumes. Enquiry records intentionally have no automatic expiry; the owner can delete them. Metrics expire after approximately 400 days; TTL deletion is asynchronous.

## Security and operational notes

- Passwords are checked with salted scrypt hashes. Session signatures use HMAC and timing-safe comparisons.
- Never put secrets in NEXT_PUBLIC variables, source code, README, logs or Git.
- The server does not log request bodies, enquiry contact details, passwords or session tokens.
- Origin checks, server validation and API authentication are enforced on the server, independently of the UI.
- The owner can add external HTTPS images; only add hosts you trust. Runtime code does not fetch arbitrary image URLs on the server.
- Security headers include frame denial, nosniff, permissions restrictions, a CSP and production HSTS. The CSP permits inline scripts/styles required by this Next.js setup; it is not a nonce-based CSP.
- Sign-out clears the current cookie. Rotate SESSION_SECRET to invalidate all issued sessions immediately.
- Review CloudWatch logs and DynamoDB backups under the personal AWS account. Backups can retain deleted data until their retention expires.
- Review the privacy notice with the owner before launch and agree on an enquiry retention policy.

## Remaining business choices and limitations

- Owner to approve copy and final photo selection.
- A business email, direct phone number and address were not supplied; none were invented. The domain fortyevents.com was supplied later and is not attached yet.
- Image-link management works. Direct photo uploads, S3 upload UI and multi-image galleries are not implemented.
- Enquiries appear in admin. Automatic email/SMS notifications, a booking calendar, payments and contracts are not implemented.
- Analytics is intentionally anonymous and approximate; visitors who decline are not counted, bots may inflate accepted counts.
- Multi-user roles, MFA, audit history, automated privacy-retention policies and a CRM integration are future enhancements.
- Never replace actual portfolio evidence with fabricated testimonials or success metrics.

## Reference documentation

- Next.js documentation bundled with the installed framework: `node_modules/next/dist/docs/`.
- Terraform AWS provider: https://registry.terraform.io/providers/hashicorp/aws/latest/docs
- Vercel OIDC for AWS: https://vercel.com/docs/oidc/aws
- Vercel CLI deploy: https://vercel.com/docs/cli/deploy

The generated `AGENTS.md` contains framework-specific guidance for future agents; read it before changing Next.js code.
