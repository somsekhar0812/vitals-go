# VitalsGo local runbook

A single, repeatable path to run the API, database, and traveler web client
locally with clearly-labelled synthetic data. Everything below is development
only — no record here is a real, provider-confirmed facility or booking.

## Prerequisites

- Node 20+ and `pnpm@9` (`corepack enable` if needed).
- Docker (for PostgreSQL + Redis).
- Install dependencies once from the repo root:

```bash
pnpm install
```

## 1. Start infrastructure (PostgreSQL + Redis)

The dev database is the Docker Postgres (PostGIS) container on `localhost:5432`.
The API uses the **`vitalsgo_api`** database (not `vitalsgo`, which belongs to a
separate project).

```bash
docker compose -f infrastructure/docker-compose.yml up -d 2>/dev/null || docker start vitalsgo-postgres-1 vitalsgo-redis-1
```

Confirm it is reachable:

```bash
docker exec vitalsgo-postgres-1 psql -U vitalsgo -d vitalsgo_api -c "select 1;"
```

## 2. Configure the API environment

```bash
cp apps/api/.env.example apps/api/.env   # first time only; the committed .env already points at vitalsgo_api
```

`apps/api/.env` must contain:

```
PORT=3001
CORS_ORIGINS=http://localhost:8081,http://127.0.0.1:8081,http://localhost:3000,http://127.0.0.1:3000
DATABASE_URL="postgresql://vitalsgo:vitalsgo@localhost:5432/vitalsgo_api?schema=public"
```

## 3. Migrate and seed synthetic fixtures

```bash
pnpm --filter @vitalsgo/api db:generate      # prisma generate
pnpm --filter @vitalsgo/api exec prisma migrate deploy
pnpm --filter @vitalsgo/api db:seed          # synthetic Mumbai pilot fixtures
```

The seed is idempotent (fixed UUIDs + upserts). It creates 3 verified sample
hospitals, 6 doctors, 6 specialties, ~750 future appointment slots, and 2 sample
properties — all clearly labelled "(Sample)".

## 4. Run the API

```bash
pnpm --filter @vitalsgo/api build
pnpm --filter @vitalsgo/api start      # http://localhost:3001
```

Health checks:

```bash
curl -s http://localhost:3001/api/health        # liveness
curl -s http://localhost:3001/api/health/ready   # readiness (DB ping; 503 if down)
```

API docs: http://localhost:3001/api/docs (OpenAPI JSON at `/api/docs-json`).

## 5. Run the traveler web client

The Next.js dev server proxies `/api/*` to the API (`VITALSGO_API_ORIGIN`,
default `http://127.0.0.1:3001`), so no CORS or base-URL config is needed.

```bash
pnpm --filter @vitalsgo/traveler-web dev    # http://localhost:3000
```

Then: register an account → **Explore** → **VitalsGo pilot hospitals · Mumbai**
→ pick a hospital → doctor → time → submit. The request is a real, persisted,
provider-*unconfirmed* record; see it in **My Journey**.

### Nearby hospitals (Google Places)

"Find care near you" queries real hospitals by GPS through the API's provider-
directory adapters (`apps/api/src/nearby/`). The key is **server-side only**:

1. In Google Cloud, enable **Places API (New)** + billing, create an API key.
2. Put it in `apps/api/.env`: `GOOGLE_MAPS_API_KEY=...` and restart the API.
3. Confirm: `curl "http://localhost:3001/api/nearby/sources"` lists `google_places`.

Until a key is set, the endpoint returns `configured:false` and the UI shows a
clear "not configured" message — nothing breaks. Booking always runs on the
seeded VitalsGo pilot hospitals, never on these external listings. An
ABDM/Eka Care adapter is scaffolded at `apps/api/src/nearby/eka-care.adapter.ts`
(inert until `EKA_API_BASE_URL`/`EKA_CLIENT_ID`/`EKA_CLIENT_SECRET` are set and
the request is implemented).

> The old DoctorsAPI integration and its `DOCTORS_API_KEY` in
> `apps/traveler-web/.env.local` are no longer used — remove that line, and
> rotate the key if it was ever shared.

## 6. Staff portal accounts (seeded)

The seed creates development staff accounts (password `ProviderDemo123456`) so
the portals can be used immediately. These are synthetic accounts only.

| Portal | Email | Scope |
|---|---|---|
| Provider | `provider@harborview.sample.vitalsgo.test` | Harborview hospital |
| Provider | `provider@lotusgrove.sample.vitalsgo.test` | Lotus Grove hospital |
| Provider | `provider@sattvacare.sample.vitalsgo.test` | Sattva Care clinic |
| Property | `staff@groveresidency.sample.vitalsgo.test` | Grove Residency |

Run the provider portal and sign in to see and act on the appointment requests
travellers create (confirm / reject / complete), with the freed slot returned to
availability on cancel/reject:

```bash
pnpm --filter @vitalsgo/provider-portal dev
```

End-to-end loop: a traveller books in `traveler-web` → the hospital's provider
confirms in `provider-portal` → the traveller's **My Journey** shows
`confirmed_by_hospital_staff` (still a synthetic record, not an externally
verified booking).

## 7. Create the first platform admin (optional, for the admin portal)

```bash
BOOTSTRAP_ADMIN_EMAIL=admin@example.test BOOTSTRAP_ADMIN_PASSWORD='ChangeMe123456' \
  pnpm --filter @vitalsgo/api db:bootstrap-admin
```

## Quality gates

```bash
pnpm -r --if-present typecheck
pnpm -r --if-present lint
pnpm -r --if-present build
pnpm test                                  # unit tests; DB integration tests skip by default
```

Run the database integration tests against the seeded dev DB:

```bash
RUN_INTEGRATION_TESTS=true \
TEST_DATABASE_URL="postgresql://vitalsgo:vitalsgo@localhost:5432/vitalsgo_api?schema=public" \
  pnpm --filter @vitalsgo/api test
```

## Reset the database

```bash
pnpm --filter @vitalsgo/api exec prisma migrate reset   # drops, re-migrates; re-run db:seed after
```

## Known limitations (do not describe as production-ready)

- All provider, doctor, slot, and property records are **synthetic fixtures**,
  verified only in the local database. None is a real, bookable facility.
- Appointment and accommodation requests persist but are **never
  provider-confirmed**; the API reports `confirmationStatus: not_confirmed`.
- Medical file upload/download, consent lifecycle, notifications delivery, OTP,
  and external integrations are not enabled. See
  [PRODUCT-DELIVERY-ROADMAP.md](./PRODUCT-DELIVERY-ROADMAP.md).
