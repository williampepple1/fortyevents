# Forty Events

A complete event-planner website for **Forty Events**, built in TypeScript with Next.js App Router, React, Tailwind CSS and Node.js. The Next.js frontend is deployed on Vercel. Production data and media live on AWS in `eu-west-1` with profile `personal`: DynamoDB for enquiries and analytics, and an S3 bucket for portfolio photos. Infrastructure is managed with Terraform.

## Project brief: start here, next agent

The owner asked for a beautiful website showcasing Forty Events’ real work, an admin page for monitoring visits and enquiries, AWS deployment using the personal profile, and a README explaining the project for future agents. Preserve this scope and the existing green-and-ivory editorial design.

Business source: https://www.instagram.com/fortyevents__/
Verified WhatsApp link from the profile: https://wa.me/message/KQDFWXS3NE4YM1
Sister ushering page: https://www.instagram.com/fortyevents_ushers/

On 27 December 2026, the user explicitly authorised using the Instagram portfolio and offered to log in. The connected browser was already signed in. Visible profile details and post captions were reviewed; selected cover photos were downloaded and stored in `public/media`. These are real portfolio images, not stock imagery. Credits and original post links are retained in `src/lib/content.ts` and `public/media/sources.json`. Some are reel cover frames and collages; original full-resolution client photos would improve the gallery further. Do not download or add reel music.

The visible profile described event planning, coordination, décor, corporate, weddings and social events. Verified examples include Tolu & Gbenga’s wedding, the Unilag Alumni 55th Anniversary Awards & Recognition Dinner, and a proposal setup. Marketing copy is newly written; no fabricated reviews, client counts, awards, pricing, addresses, email addresses or phone numbers were added. The official logo and icon live in `public/brand` and are used on the site and as the installable app icon.

## Current delivery status

- Public website, portfolio, privacy page, enquiry backend and protected admin dashboard implemented.
- Local development credentials generated in ignored files; see Local admin below.
- Live website: https://fortyevents.com
- Admin sign-in: https://fortyevents.com/admin
- Vercel alias: https://fortyevents.vercel.app
- AWS account `628711466156`, region `eu-west-1`, profile `personal`
- DynamoDB table: `fortyevents-data`
- Media bucket: `fortyevents-media-628711466156`
- Media origin: https://fortyevents-media-628711466156.s3.eu-west-1.amazonaws.com
- Verified on 27 December 2026: the site is hosted on the Vercel team `williampepple1s-projects` at https://fortyevents.com. Homepage returns 200, the brand logo loads, photos load from the S3 origin, `/admin` redirects to login, and unauthenticated `GET /api/admin/overview` returns 401. `www.fortyevents.com` redirects to the apex domain. The same day, the five new Instagram galleries were published and verified on `/portfolio`, followed by five further galleries from the additional event discoveries.
- CloudFront was not used. This AWS account cannot create CloudFront distributions until AWS verifies the account. The frontend is on Vercel and portfolio photos are served from S3.
- Portfolio image binaries stay in local `public/media` for development and are gitignored. They are not on GitHub.
- Production admin password is in ignored `.local/production-admin-password.txt`. Do not commit it.
- Source is versioned in Git. Portfolio image binaries remain gitignored and are served from S3 in production.

## New portfolio photo collection — 27 December 2026

The user supplied seven Instagram links representing six unique posts; the repeated DaFjwkUDbDa link was processed once. **34 distinct original JPEGs** were downloaded unchanged into gitignored `public/media/portfolio-*.jpg` files (11,610,656 bytes total). Source links, slide numbers, dimensions, SHA-256 digests, caption summaries and credited vendors are recorded in `public/media/sources.json`. Temporary CDN URLs remain only in ignored `.local/portfolio-import` working files.

| Gallery | Post IDs | Photos |
| --- | --- | ---: |
| Fieldbase: Engineering Excellence | DdTR09MliMy | 10 |
| Forever starts here (proposal) | DaFjwkUDbDa | 7 |
| #TOInfinity26 (wedding and couple portraits) | DVmMG5_DbwO, DVguOjJDaqI | 9 |
| #MeetTheTobe2025 | DP33gTFjKV- | 1 |
| Afterparty moments | DC6nYQrI2uf | 7 |

Five new default portfolio stories are defined in `src/lib/instagram-portfolio.ts` and included by `src/lib/content.ts`. They use the existing multi-photo gallery, and the owner can manage their visibility and details in admin.

This collection was uploaded and published on 27 December 2026. AWS profile `personal` resolved to account `628711466156`. All 34 local originals matched the manifest sizes and SHA-256 digests. Each file was uploaded to `s3://fortyevents-media-628711466156/media/<filename>` with JPEG content type and checksum metadata, then confirmed with `head-object`. Upload finished at 14:02 West Africa Time. All 34 public HTTPS URLs returned 200, `image/jpeg`, and the expected byte size.

The frontend was deployed at 14:04 West Africa Time as `dpl_3MKmdhA8ZUWNXYB38eWqWvh2B3SU` (`https://fortyevents-bx39odzup-williampepple1s-projects.vercel.app`), aliased to https://fortyevents.com. Live `/portfolio` returned 200 and showed the five new stories alongside the existing five. Fieldbase opened with 10 photos, Forever starts here with 7, #TOInfinity26 with 9, #MeetTheTobe2025 with 1, and Afterparty moments with 7. Photo navigation, category filters, source links and credits were checked on desktop and Fieldbase was also opened on a mobile viewport. Every new displayed photo resolved to the S3 origin and loaded. Homepage, `/admin` redirect, unauthenticated overview 401, and the `www` redirect remained intact. Photo binaries stay out of Git. No production DynamoDB records were seeded or changed.

## Additional event collection, 27 December 2026

Five further occasions from the Instagram profile review were collected the same day. **17 distinct JPEGs** were downloaded unchanged into gitignored `public/media/portfolio-*.jpg` files. Related birthday posts were kept as one occasion. House of Stark grand opening and Christmas/pop-up decor remain separate stories. Two blank bridal stills (`DEIfCA6oejh`, `DEIe9h3IkAw`) were excluded. The bride is named Lanle from the verified graphic; no full name was inferred from `@lanle_sterling`. The Christmas story is described as decor work only.

| Gallery | Photos | Notes |
| --- | ---: | --- |
| Olori's 60th birthday | 5 | One still and four reel covers |
| A housewarming celebration | 6 | Three carousel stills and three reel covers |
| Lanle's bridal shower | 4 | One graphic still and three reel covers |
| House of Stark grand opening | 1 | Reel cover; separate stills were not confirmed |
| House of Stark Christmas decor | 1 | Reel cover; caption establishes decor |

These 17 photos are prepared in `src/lib/instagram-portfolio.ts` and `public/media/sources.json`. Temporary CDN URLs remain only in ignored `.local/portfolio-import-2` working files. The previous 34-photo collection is unchanged.

This additional collection was uploaded and published on 27 December 2026. AWS profile `personal` resolved to account `628711466156`. All 17 local originals matched the source sizes and SHA-256 digests. Each file was uploaded to `s3://fortyevents-media-628711466156/media/<filename>` with JPEG content type and checksum metadata, then confirmed with `head-object`. Upload finished at 14:35 West Africa Time. All 17 public HTTPS URLs returned 200, `image/jpeg`, and the expected byte size.

The frontend was deployed at 14:37 West Africa Time as `dpl_BppGN4Q7xnSaFUa7EaZqaJ6uMbEt` (`https://fortyevents-vvv9ugg3m-williampepple1s-projects.vercel.app`), aliased to https://fortyevents.com. Live `/portfolio` returned 200 and showed the five new stories alongside the existing ten. Olori's 60th birthday opened with 5 photos, the housewarming with 6, Lanle's bridal shower with 4, and each House of Stark story with 1. Photo navigation, Social and Corporate filters, source links and credits were checked on desktop, and the House of Stark grand opening was also opened on a mobile viewport. Every new displayed photo resolved to the S3 origin and loaded. Fieldbase still opened with 10 photos. Homepage, `/admin` redirect, unauthenticated overview 401, and the `www` redirect remained intact. Photo binaries stay out of Git. No production DynamoDB records were seeded or changed.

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

Visit `/admin` (redirects to `/admin/login` until authenticated). Sign in with username `admin` and the admin password.

- Page-view chart and counts for the last 90 days, 52 weeks, 24 months, and 5 years, plus this week, this month, and this year. Counts represent consented page views, **not unique visitors**. Visit records are kept without the old 400-day expiry.
- Total and new enquiries, pipeline counts and recent conversations.
- Today / this-week strip: new enquiries, needs-reply, upcoming events and follow-ups due.
- Search, filter by status, occasion, budget and date; sort by newest, event date or last update.
- Unread highlighting; open an enquiry to mark it seen.
- Move enquiries through **New → Contacted → Booked → Closed**, including inline status changes.
- Private notes, follow-up dates, needs-reply, quotes, deposit and payment markers, and an event checklist.
- Activity trail for status, notes, follow-up and archive changes.
- Reply by email or WhatsApp from the client phone number.
- Calendar of upcoming celebrations.
- Create invoices from a blank form or an enquiry, edit line items and discounts in naira, then download or print a PDF to send to the client.
- Create mood boards from a blank form or an enquiry. Add a colour palette, keywords, creative direction and inspiration photos, then present or print the board while planning.
- Archive enquiries; export filtered enquiries to CSV with spreadsheet formula neutralisation.
- Permanently delete enquiries with an explicit confirmation.
- Add, edit, feature, hide, reorder, preview and remove portfolio stories. Upload JPEG, PNG or WebP photos, keep a gallery, or use HTTPS image URLs.
- Edit homepage copy, services and contact links.
- Change the admin password, see a session-expiry warning, and archive or delete old enquiries.
- No example visitor counts or fake enquiries in the dashboard. New enquiries are also emailed to the owner.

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

Security tests cover password verification, signed session integrity and expiry, origin checks, enquiry validation, desk helpers, invoice totals and PDFs, site-content limits and safe portfolio URLs. Integration checks cover authentication, access control, enquiry persistence, notes and status updates, portfolio CRUD, hide/reorder, website copy, retention, photo upload and analytics. Do not run the enquiry POST in that script while `ENQUIRY_NOTIFY=1`, because it would email the owner.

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
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=the-generated-salt:the-generated-hash
SESSION_SECRET=a-new-random-secret-at-least-48-characters-long
# Optional after assigning a custom domain:
# SITE_URL=https://your-domain.example
# RESEND_API_KEY=
# ENQUIRY_NOTIFY=1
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
- Confirm enquiry notification settings without sending a test email to the owner.
- Accept analytics, load a public page, and confirm a count appears in the dashboard.
- Add/edit/remove one temporary portfolio story.
- Sign out and confirm admin access is blocked.
- Record the verified production URL and AWS account/region in this README without credentials.

### Custom domain

The canonical origin is `https://fortyevents.com`. `www.fortyevents.com` redirects to that apex. DNS is hosted at Cloudflare through Hostinger. `SITE_URL` must stay `https://fortyevents.com` so enquiry and admin requests from the custom domain pass the origin check. Keep one canonical origin. After any domain change, update sitemap/Open Graph metadata and verify forms.

## Architecture and files

| Path | Purpose |
| --- | --- |
| `src/app/page.tsx` | Homepage |
| `src/app/portfolio/page.tsx` | Full portfolio |
| `src/app/privacy/page.tsx` | Privacy notice |
| `src/app/admin/` | Protected server-side admin entry points and login |
| `src/app/api/[...path]/route.ts` | Node.js API routes |
| `src/app/api/admin/upload/route.ts` | Authenticated portfolio photo upload |
| `src/app/api/admin/invoices/[id]/pdf/route.ts` | Authenticated invoice PDF download and print |
| `src/components/dashboard.tsx` | Admin desk: enquiries, invoices, calendar, portfolio, website copy and settings |
| `src/components/invoice-desk.tsx` | Invoice create, edit, PDF download and print |
| `src/lib/invoice.ts` | Invoice totals, numbering and enquiry prefill |
| `src/lib/invoice-pdf.ts` | Invoice PDF generation |
| `src/components/enquiry-form.tsx` | Public enquiry form |
| `src/components/analytics.tsx` | Consent preferences and page-view tracking |
| `src/components/portfolio.tsx` | Filters and portfolio dialogs |
| `src/app/globals.css` | Tailwind import and responsive design system |
| `src/lib/content.ts` | Verified contact links, service copy and default portfolio |
| `src/lib/validation.ts` | Shared Zod validation |
| `src/lib/db.ts` | DynamoDB and local development persistence |
| `src/lib/auth.ts` | Password checks, session signing and origin validation |
| `src/lib/desk.ts` | Enquiry normalisation, activity trail and WhatsApp reply links |
| `src/lib/upload.ts` | Local or S3 portfolio photo storage |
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
| POST | `/api/login` | Rate-limited owner sign-in with username and password |
| POST | `/api/logout` | Clear session cookie |
| POST | `/api/enquiries` | Validate and save an enquiry, then email the owner when `ENQUIRY_NOTIFY=1` |
| POST | `/api/visits` | Record a consented public-page view |
| GET | `/api/admin/overview` | Enquiries, invoices, page counts, portfolio, site copy and session expiry |
| PUT | `/api/admin/invoices` | Create or update an invoice |
| DELETE | `/api/admin/invoices` | Delete an invoice |
| GET | `/api/admin/invoices/:id/pdf` | Download an invoice PDF. Add `?print=1` to open it for printing |
| GET | `/api/admin/session` | Current session expiry |
| POST | `/api/admin/password` | Change the admin password |
| PATCH | `/api/admin/enquiries` | Update status, notes, follow-up, quote, payment markers, tasks or archive |
| DELETE | `/api/admin/enquiries` | Delete an enquiry |
| POST | `/api/admin/retention` | Archive old closed enquiries or delete archived enquiries |
| PUT | `/api/admin/projects` | Create/update a portfolio story |
| PATCH | `/api/admin/projects` | Hide, feature or reorder a story |
| DELETE | `/api/admin/projects` | Remove a portfolio story |
| POST | `/api/admin/upload` | Upload a portfolio photo |
| PUT | `/api/admin/content` | Save homepage copy, services and contact links |

Private API responses use `Cache-Control: no-store`. Session lifetime is eight hours. Login limits are shared across the site (15 attempts / 15 minutes), enquiries are limited to 100 / hour, and analytics to 3,000 / hour. These conservative shared limits avoid storing IP addresses; add a managed edge bot-control solution if traffic grows.

### DynamoDB records

One table, string partition key `pk`, string sort key `sk`.

| pk | sk | Data |
| --- | --- | --- |
| ENQUIRY | UUID | Contact details, event details, consent, status, notes, follow-up, quote, payment markers, tasks, activity, createdAt |
| INVOICE | UUID | Client details, event details, line items, discount, notes, status, invoice number |
| MOODBOARD | UUID | Event planning board with client details, palette, keywords, notes and inspiration photos |
| COUNTER | invoice | Sequential invoice number, no TTL |
| PROJECT | story slug | Portfolio overrides, gallery, hide/reorder flags or deleted tombstone |
| CONTENT | site | Editable homepage copy, services and contact links |
| AUTH | admin | Password hash after a desk password change |
| VISITS | YYYY-MM-DD#path, W#YYYY-Www#path, M#YYYY-MM#path, Y#YYYY#path | Atomic page-view count and weekly, monthly, yearly totals. No TTL |
| RATE | operation#time-bucket | Atomic request counter, TTL |

Default projects come from version-controlled content. DynamoDB overrides merge by ID. A tombstone hides a default story without it reappearing on the next request. An empty gallery stays empty after all defaults are removed.

Queries follow DynamoDB pagination. This small-business dashboard loads all enquiries at once; add cursor pagination and date/status indexes for large volumes. Enquiry records have no automatic expiry; the owner can archive closed records and delete archived ones from Settings. Rate-limit counters expire asynchronously. Visit counts are kept so the desk can show weekly, monthly, and yearly history.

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
- A business email, direct phone number and address were not supplied; none were invented.
- Photo upload writes to `public/media` locally and to S3 in production. `MEDIA_BUCKET` and the Vercel `s3:PutObject` permission are in place.
- Enquiries appear in admin and are emailed to the owner through Resend when `ENQUIRY_NOTIFY=1`. Invoices can be created and printed as PDFs from the desk. Mood boards can be created while planning an event. Bank details, a business address and tax IDs were not supplied, so they are not printed on invoices. Card payments, contracts and SMS are not implemented.
- Analytics is intentionally anonymous and approximate; visitors who decline are not counted, bots may inflate accepted counts.
- A second admin user, MFA and a client-facing status page were left for later.
- Never replace actual portfolio evidence with fabricated testimonials or success metrics.

## Reference documentation

- Next.js documentation bundled with the installed framework: `node_modules/next/dist/docs/`.
- Terraform AWS provider: https://registry.terraform.io/providers/hashicorp/aws/latest/docs
- Vercel OIDC for AWS: https://vercel.com/docs/oidc/aws
- Vercel CLI deploy: https://vercel.com/docs/cli/deploy

The generated `AGENTS.md` contains framework-specific guidance for future agents; read it before changing Next.js code.
