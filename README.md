# Attendly

Attendly is a classroom attendance app. Teachers open a QR session for a class, and enrolled students scan the code or enter it manually to check in.

I built Attendly for a university DevSecOps course to practice web authorization, database permissions, and automated security checks. This portfolio edition uses fresh infrastructure and synthetic examples.

[Try the live demo](https://attendly-portfolio.vercel.app/login) · [Run locally](#run-locally) · [Try a check-in locally](#try-a-check-in-locally) · [Security design](#security-design) · [Verification](#verification)

![Attendly landing page with a sample QR attendance session](docs/landing-page.png)

## Live demo

Open the [Attendly demo](https://attendly-portfolio.vercel.app/login) and choose **Teacher demo** or **Student demo**. Both accounts use the shared **DEMO101 · DevSecOps Lab** sample class. The student is already enrolled, and the demo requires no signup or password.

1. Open **Teacher demo** in a regular browser window and **Student demo** in a private window to keep the two sessions separate.
2. As the teacher, open **QR Code**, select **DEMO101 · DevSecOps Lab**, and choose **Generate QR session**.
3. As the student, open **Scan Check-In** and scan the code. To try it on one screen, copy the session ID and token from the teacher’s **View raw payload** panel, then paste them into **Manual check-in** and select **Submit check-in**.
4. Find the check-in in the student’s **Attendance History** and in the teacher’s **Dashboard → Attendance logs**.

### QR check-in walkthrough

![Demo teacher generates a QR code, the student checks in manually, and the new record appears in Attendance History](docs/qr-check-in-demo.gif)

### Teacher dashboard

![Teacher dashboard showing the DevSecOps Lab sample class and attendance log controls](docs/teacher-dashboard.jpg)

### Student dashboard

![Student dashboard showing the QR scanner, manual check-in form, and Attendance History navigation](docs/student-dashboard.jpg)

## Run locally

Use Node.js 24, npm, a fresh Supabase project, and a dedicated Upstash Redis database.

1. Clone the repository and install the locked dependencies.

   ```bash
   git clone https://github.com/Iqou/attendly.git
   cd attendly
   npm ci
   ```

2. Run the [database schema](docs/supabase-schema.sql) in the new Supabase project's SQL Editor.
3. In Supabase Auth, enable the email provider with email confirmation, and set the **Site URL** to `http://localhost:3000`. Use the confirmation link below in the **Confirm signup** template. Configure mail delivery for the recipients who will test the app.

   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}">Confirm your Attendly account</a>
   ```

4. Copy `.env.example` to `.env.local`. Bash users can run `cp .env.example .env.local`. In PowerShell, use `Copy-Item .env.example .env.local`.

   | Setting | Value |
   | --- | --- |
   | `APP_ORIGIN` | `http://localhost:3000` for local development. Use the deployment's exact HTTPS origin when hosting. |
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project URL and Supabase publishable or legacy anon key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase key |
   | `QR_TOKEN_SIGNING_KEY` | A randomly generated server-only secret. Generate it locally with `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"`. |
   | `QR_TOKEN_TTL_SECONDS` | Default lifetime when an API request omits one. Defaults to 45 seconds, with a range of 15–180 seconds. |
   | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash REST endpoint and server-side token |

5. Run `npm run dev` and open [http://localhost:3000](http://localhost:3000). The [API route index](http://localhost:3000/docs) is served by the application. The [OpenAPI JSON](http://localhost:3000/api/docs) can also be opened in an API client.

## Try a check-in locally

1. Register two accounts and confirm each email. Use the [teacher setup guide](docs/teacher-setup.md) to assign the teacher role to one account. Keep the two accounts in separate browser sessions.
2. As the teacher, create a class from the **Dashboard** and enroll the student by their verified email. You can also schedule meetings and review attendance from the teacher workspace.
3. In **QR Code**, start a session and display its code. Use **Rotate token** to replace an expired code.
4. In the student workspace, open **Scan Check-In**. Scan the code with a camera on HTTPS or localhost, or use **Manual check-in** with the session ID and token from the teacher's **View raw payload** panel. A successful check-in appears in both the student's history and the teacher's logs.

## Security design

| Control | Implementation |
| --- | --- |
| Identity and roles | Supabase confirms student emails. Database administrators assign teacher roles. The browser receives an HttpOnly session cookie, and API handlers verify the role and resource permissions. |
| Database permissions | Row-level security limits user-scoped profile, class, and schedule reads. Browser roles cannot write directly to attendance tables or change roles. The Next.js server handles privileged operations through repositories. |
| QR integrity | The server signs QR tokens. PostgreSQL checks the current token hash, expiration, and enrollment in the same transaction as the attendance insert. A unique constraint rejects duplicate check-ins. |
| Browser and API controls | A fresh CSP nonce authorizes Next.js scripts. State-changing requests require the configured origin. Request bodies are checked for size, media type, and shape. Redis limits repeat requests per account and applies a shared limit to sign-in and registration. |
| Release checks | Read-only GitHub Actions run lint, type checks, regression tests, npm audit, Gitleaks, Semgrep, and a production smoke test. [Workflow](.github/workflows/checks.yml) |

```mermaid
flowchart LR
    Browser["Teacher and student workspaces"] --> API["Next.js route handlers"]
    API --> Auth["Supabase Auth"]
    API --> Redis["Upstash Redis"]
    API --> Services["Class and attendance services"]
    Services --> Database["PostgreSQL policies and attendance transaction"]
```

A valid QR check-in verifies an enrolled account and a current code. A teacher still needs to supervise in-person attendance. Token rotation is manual and clears from the teacher's view when the page is reloaded.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
node tests/smoke.mjs
```

The database tests run the schema in an embedded PostgreSQL instance. The production smoke test starts a local server with synthetic settings and checks page rendering, CSP, and authentication boundaries. A complete classroom check-in uses a configured Supabase project, email delivery, and Upstash.

The app uses Next.js 16, React, TypeScript, Tailwind CSS, Supabase, and Upstash. It is a course portfolio project with no project-wide open-source license.
