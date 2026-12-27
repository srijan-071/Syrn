# Production Deployment Guide — syrnstyle.shop

## 1. Environment Variables
Copy `.env.example` to your hosting environment (Vercel / Railway / Node server) and set:
- `NEXT_PUBLIC_SITE_URL="https://syrnstyle.shop"`
- `DATABASE_URL` — Managed PostgreSQL connection string (Neon, Supabase, RDS, or Railway).
- `AUTH_SECRET` — Strong 32+ character HMAC signing key (`openssl rand -hex 32`).
- `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` — Admin credentials before running `npm run migrate:catalog`.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` — Cloudinary credentials for media CDN hosting.
- `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` — Stripe live keys & webhook endpoint (`/api/webhooks/stripe`).
- `RESEND_API_KEY` or `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS` and `EMAIL_FROM` — Transactional email delivery.
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` — Optional Google Analytics 4 measurement ID.

## 2. Database & Catalog Migration
```bash
npx prisma db push
npm run migrate:catalog
npm run migrate:cloudinary
```

## 3. DNS & SSL for syrnstyle.shop
- Add apex `A` record (`76.76.21.21` for Vercel or your host IP) and `www` `CNAME` (`cname.vercel-dns.com`).
- Enable automatic Let's Encrypt / Edge TLS 1.3 SSL and enforce HTTPS redirects + HSTS (configured in `vercel.json`).
- Verify `https://syrnstyle.shop/sitemap.xml` and `https://syrnstyle.shop/robots.txt` in Google Search Console.
