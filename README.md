# Syrn

Luxury editorial lingerie e-commerce platform built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, Prisma ORM, and PostgreSQL (`syrnstyle.shop`).

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React
- **Backend:** Next.js Route Handlers (REST APIs), PostgreSQL, Prisma ORM
- **Commerce & Media:** Stripe payments & webhooks, Cloudinary media support, HMAC JWT sessions (`jose` + `bcryptjs`), transactional email (`nodemailer` / Resend)

## Local Setup

```bash
cp .env.example .env
npm install
npm run db:start
npm run db:push
npm run migrate:catalog
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to browse the storefront.

## Scripts

- `npm run dev` — Start local development server
- `npm run lint` — Run ESLint checks
- `npm run typecheck` — Run TypeScript typechecking
- `npm run build` — Build production application
- `npm run start` — Start production Next.js server
- `npm run migrate:catalog` — Import catalog JSON, media manifest, and collections into PostgreSQL
- `npm run migrate:cloudinary` — Sync product media assets to Cloudinary

## Production Deployment

This application relies on server-side rendering, Next.js API Route Handlers (`/api/*`), and PostgreSQL via Prisma ORM. See [DEPLOYMENT.md](./DEPLOYMENT.md) and [vercel.json](./vercel.json) for production deployment instructions (Vercel / Node.js + managed PostgreSQL).
