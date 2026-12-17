# Deploy FlowPilot on Vercel (about 10 minutes)

You need: a Vercel account (free Hobby plan is fine) and the Neon database you already use.

1. **Apply the migrations to Neon** (once, and again after any new migration). On your PC, with `.env` pointing at Neon:
   `npx prisma migrate deploy`
2. **Import the project:** vercel.com -> Add New -> Project -> pick `Anu7891/flowpilot-app`. Framework is detected as Next.js; leave the build settings as they are.
3. **Add Environment Variables** (Settings -> Environment Variables, all environments):
   - `DATABASE_URL` - Neon *pooled* connection string (host contains `-pooler`)
   - `DIRECT_URL` - Neon *direct* connection string (no `-pooler`)
   - `AUTH_SECRET` - a NEW long random string for production (`openssl rand -hex 32`). Do not reuse your local one.
   - `APP_URL` - your final address, e.g. `https://flowpilot-app.vercel.app` (used in password-reset links)
4. Click **Deploy**. Every merge to `main` then redeploys automatically.
5. Open the URL, sign up, and create a workspace to check it works.

## Optional: demo login
Add `DEMO_MODE` = `1` to show a **Try the demo** button on the login page. Each visitor gets their own throwaway account with a sample project (limited to 5 per hour per IP). Remove the variable to switch it off. Demo accounts stay in the database, so delete rows whose email ends in `@demo.flowpilot.invalid` now and then to stay inside Neon's free storage.

## Good to know
- **Emails are not sent yet.** Password-reset links are only printed in the Vercel function logs (Project -> Logs) until an email provider is added in `src/server/email/sendEmail.ts`.
- **Rate limiting is in memory**, so on Vercel each server instance counts separately. Fine for a demo; use Redis (e.g. Upstash) before real traffic.
- Google/GitHub sign-in buttons are visual only for now.
