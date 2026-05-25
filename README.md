# Influencio AI SMM Tool

Full-stack internal agency tool for generating branded ad/social media images with the OpenAI Image Generation API. It is not a SaaS: there is no public signup, billing, subscription plan, or client login.

## Stack

- Next.js + Tailwind CSS
- Next.js API routes
- PostgreSQL + Prisma
- Local file storage under `storage/`
- Simple admin/employee cookie login
- Docker + docker-compose

## Setup

1. Copy `.env.example` to `.env` and add `OPENAI_API_KEY`, `AUTH_SECRET`, and `SEED_ADMIN_PASSWORD`.
2. Start PostgreSQL with Docker: `docker compose up -d db`
3. Install dependencies: `npm install`
4. Run migrations: `npx prisma migrate dev --name init`
5. Seed login and sample clients: `npm run prisma:seed`
6. Start the app: `npm run dev`

Default seeded admin:

- Email: `admin@influencioads.com`
- Password: use the value you set in `SEED_ADMIN_PASSWORD` before running `npm run prisma:seed`.

## Docker

After adding your `.env` values:

```bash
docker compose up --build
```

The app container runs `prisma migrate deploy` on startup. Seed demo users and clients from your host after the database is up:

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/smm_tool?schema=public npm run prisma:seed
```

## Features

- Admin/employee login
- Clients CRUD with brand colors, fonts, logo upload, and guidelines
- Creative generator with client, purpose, dimension, headline, subheadline, CTA, offer, tone, and instructions
- Automatic prompt builder using the client brand kit
- GPT copy/planning, GPT prompt writing, and OpenAI image generation routes
- Local image persistence and download endpoint
- Creative history with filters and per-generation cost tracking
- Monthly usage/cost counter on dashboard
- Asset library grouped by client

## Environment Variables

- `OPENAI_API_KEY`
- `OPENAI_IMAGE_MODEL`
- `OPENAI_PLANNER_MODEL`
- `OPENAI_COPY_MODEL`
- `OPENAI_PROMPT_MODEL`
- `DATABASE_URL`
- `STORAGE_TYPE=local`
- `AUTH_SECRET`
- `SEED_ADMIN_PASSWORD`

## Storage Roadmap

The storage logic is isolated in `src/lib/storage.ts`. To add S3 or Cloudflare R2 later, implement another adapter there and switch behavior based on `STORAGE_TYPE`.
