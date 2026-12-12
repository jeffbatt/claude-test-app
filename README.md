# Barbershop booking

An online booking app for a barbershop. Customers pick a service, a barber, a day and a free time, and book with their name and phone number. The shop owner logs in at `/shop` to see each day's appointments by barber, search customers, and mark visits done or cancelled.

Built with Next.js (React + TypeScript) and Postgres.

## Set up your shop

Edit `lib/config.ts` to change the shop name, opening hours, services, prices and barbers.

## Run it on your computer

You need Node.js 18.18 or newer and a Postgres database.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Open http://localhost:3000 to book, and http://localhost:3000/shop for the dashboard. The database table is created automatically the first time the app runs.

## Settings

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `ADMIN_PASSWORD` | Password for the shop dashboard |
| `SESSION_SECRET` | Long random string used to sign the login cookie |
| `SHOP_TZ` | The shop's time zone, such as `America/New_York` |
| `DATABASE_SSL` | Set to `false` for a local database without SSL |
| `ADMIN_EMAIL` | Email address that can reset the admin password |
| `RESEND_API_KEY` | Key from resend.com, used to email the reset link |
| `EMAIL_FROM` | Optional sender, for example `Barbershop <bookings@yourdomain.com>`, once your domain is verified in Resend |

## Forgot password

The login page has a **Forgot password?** link. Typing the `ADMIN_EMAIL` address emails a one-time link (valid for 30 minutes) to set a new password. A password set this way replaces `ADMIN_PASSWORD` and signs out every open session. Until Resend is set up, the owner can still change `ADMIN_PASSWORD` on Render.

Resend's free plan can send from its test address `onboarding@resend.dev` only to the email you signed up to Resend with, so use that same email as `ADMIN_EMAIL`, or verify your own domain in Resend and set `EMAIL_FROM`.

## Deploy to Render

1. Push this repo to GitHub.
2. In Render, choose **New > Blueprint** and pick the repo. `render.yaml` sets up the web app and a Postgres database.
3. When asked, type in an `ADMIN_PASSWORD`. Render generates `SESSION_SECRET` for you.
4. Every push to `main` redeploys automatically.

On Render's free plan the app sleeps after 15 minutes without visitors, and the free database expires after 30 days. Upgrade both before real customers rely on it.
