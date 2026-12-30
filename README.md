# VitalsGo

VitalsGo helps people who travel for healthcare find a hospital, request an
appointment and keep their medical documents in one place. The current pilot
covers hospitals only; the accommodation screens are kept but hidden.

**This is a demo.** The bookable hospitals, doctors and slots are
samples. Nothing here makes a real booking or takes a payment. Do not enter real
patient information.

## What is in this repository

| Folder | What it is |
| --- | --- |
| `apps/traveler-web` | Traveler website (Next.js) |
| `apps/mobile` | Traveler mobile app (Expo) |
| `apps/provider-portal` | Hospital staff portal |
| `apps/property-portal` | Accommodation staff portal |
| `apps/admin-portal` | VitalsGo admin portal |
| `apps/api` | API (NestJS, Prisma, PostgreSQL) |
| `packages/` | Shared types, validation and API client |

**Front end:** `traveler-web`, `mobile` and the portals. **Back end:** `api`, with
its database in `api/prisma`. **Hosting:** `infrastructure/cloudflare`. Each one
is built and put online separately: see [Put it online](docs/DEPLOY.md).

## Start it

You need Node 20 or newer, pnpm 9 and Docker. Run everything from this folder.

**First time only**

```bash
pnpm install
cp -n apps/api/.env.example apps/api/.env
docker compose -f infrastructure/docker-compose.yml up -d
pnpm --filter "./packages/*" build
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:seed
```

Check that `DATABASE_URL` in `apps/api/.env` points to your local `vitalsgo_api`
database before running the last three commands.

**Medical files and email** stay off until you add the Cloudflare R2 and SMTP
settings. See the [runbook](docs/RUNBOOK.md#2-configure-the-api-environment).

**After pulling new code**, run `pnpm install`, `pnpm db:generate` and
`pnpm db:migrate:deploy` again.

**Every time:** start Docker, then run each command in its own terminal.

```bash
pnpm --filter @vitalsgo/api start:dev
pnpm --filter @vitalsgo/traveler-web dev
pnpm --filter @vitalsgo/provider-portal dev -p 3002
pnpm --filter @vitalsgo/property-portal dev -p 3004
pnpm --filter @vitalsgo/admin-portal dev -p 3006
pnpm --filter @vitalsgo/mobile dev --web
```

| App | Address |
| --- | --- |
| Traveler website | http://localhost:3000 |
| API documentation | http://localhost:3001/api/docs |
| Hospital portal | http://localhost:3002 |
| Property portal | http://localhost:3004 |
| Admin portal | http://localhost:3006 |
| Mobile app in a browser | http://localhost:8081 |

Sample logins are in the [demo script](docs/DEMO-SCRIPT.md).

**No appointment times showing?** Sample slots cover 21 days. Run
`pnpm db:seed` to add more; it keeps existing bookings.

## Check your changes

```bash
pnpm check
```

See the [runbook](docs/RUNBOOK.md) to include the database tests.

## Documents

- [Product summary](docs/PRODUCT-SUMMARY.md)
- [Demo script](docs/DEMO-SCRIPT.md)
- [Put it online](docs/DEPLOY.md)
- [What works on each screen](apps/traveler-web/docs/SCREENS.md)
- [Runbook](docs/RUNBOOK.md)
- [Security](docs/security.md)
- [Roadmap](docs/PRODUCT-DELIVERY-ROADMAP.md)
- [API contracts](docs/API-CONTRACTS.md)
- [Project rules](AGENTS.md)
