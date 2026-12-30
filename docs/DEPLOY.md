# Put VitalsGo online with Cloudflare

Each part is hosted separately and can be updated on its own.

| Part | Folder | Cloudflare name | Example address | Update it with |
| --- | --- | --- | --- | --- |
| Mobile website | `apps/traveler-web` | `vitalsgo-web` | `app.yourdomain.com` | `pnpm cloud:web` |
| Hospital portal | `apps/provider-portal` | `vitalsgo-hospital` | `hospital.yourdomain.com` | `pnpm cloud:hospital` |
| Admin portal | `apps/admin-portal` | `vitalsgo-admin` | `admin.yourdomain.com` | `pnpm cloud:admin` |
| API (backend) | `apps/api` | `vitalsgo-api` | `api.yourdomain.com` | `pnpm cloud:api` |
| Medical files | - | R2 bucket | private | already set up |
| Database | `apps/api/prisma` | not on Cloudflare | private | `pnpm cloud:database` |
| Mobile app | `apps/mobile` | app stores | - | Expo, step 7 |

**What is free:** the three websites work on Cloudflare's free plan, and so does
Neon for testing. **What is not:** the API.

The three websites are plain files on Workers. The API is a normal Node.js
server, so it runs in a **Cloudflare Container**. Containers need the **Workers
Paid plan** (from $5 a month; check the
[current prices](https://developers.cloudflare.com/containers/platform/pricing/)).
The way this setup runs containers is marked "beta" by Cloudflare.

**Database:** VitalsGo uses PostgreSQL, which Cloudflare does not host. Its own
database, D1, is a different type and would mean rewriting the backend. Use a
PostgreSQL service; step 2 uses Neon.

## 1. Cloudflare

1. Turn on the **Workers Paid** plan: Workers & Pages, then Plans.
2. Make sure your domain is in this Cloudflare account. If you bought it
   elsewhere, choose **Add a domain** and change its nameservers as shown.
3. Connect this computer. A browser window opens for you to approve:

```bash
pnpm cloud:login
```

## 2. Database: Neon

The free plan is enough to test with: no card needed, 1 GB of storage, and 100
compute hours a month. When those hours run out, the database stops until the
next month, so move to a paid plan before real users
([current prices](https://neon.com/pricing)).

1. Sign up at [neon.com](https://neon.com) and create a project named `vitalsgo`.
2. For the region, choose **AWS Asia Pacific (Singapore)**. It is the closest one
   to India, and it cannot be changed later.
3. Click **Connect**, turn **Connection pooling off**, and copy the address. It
   must end with `sslmode=require`; delete anything after that.

## 3. Live settings

Create `apps/api/.env.production`. Git ignores it. Never use the values from
your test database here.

```
DATABASE_URL=postgresql://...?sslmode=require
APP_URL=https://app.yourdomain.com
CORS_ORIGINS=https://app.yourdomain.com
STORAGE_ENDPOINT=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
MAIL_FROM=VitalsGo <no-reply@yourdomain.com>
GOOGLE_MAPS_API_KEY=
```

Use a separate R2 bucket for the live site, so test files never mix with real
ones. Then check the file and your login:

```bash
pnpm cloud:check
```

## 4. Put it online

Start Docker, then run these one at a time:

```bash
pnpm cloud:database
```

```bash
pnpm cloud:first-admin
```

```bash
pnpm cloud:api
```

```bash
pnpm cloud:web
```

```bash
pnpm cloud:hospital
```

```bash
pnpm cloud:admin
```

The first API upload can take several minutes, and Cloudflare may need a few
more before it answers.

**Do not run `pnpm db:seed` on the live database.** It adds sample hospitals and
sample logins, and refuses unless you force it.

## 5. Connect your domain

For each of the four, open **Workers & Pages**, choose the name, then
**Settings, Domains & Routes, Add, Custom domain**, and type its address from
the table above.

## 6. Check it

1. Open `https://app.yourdomain.com/api/health/ready`. It should say `"ok"`.
2. Create an account with your own email and click the link you receive.
3. Sign in to the admin portal, add a hospital and a staff login, then add a
   doctor and times. The steps are in the [runbook](RUNBOOK.md#add-a-real-hospital).
4. Book, confirm and cancel one visit from a real phone.

**The API sleeps after 30 minutes without visitors.** The next visit takes a few
seconds longer.

**To undo an update:** `pnpm --filter @vitalsgo/cloudflare exec wrangler rollback -c web.wrangler.jsonc`
(or `api`, `hospital`, `admin`). This does not undo database changes, so take a
database backup before each `pnpm cloud:database`.

## 7. Mobile app

You need a free account at [expo.dev](https://expo.dev). From `apps/mobile`:

1. `npx eas-cli@latest login`, then `npx eas-cli@latest init`.
2. Tell the app where your API is, for test and live builds:
   `npx eas-cli@latest env:create --name EXPO_PUBLIC_API_URL --value https://api.yourdomain.com --visibility plaintext --environment preview --environment production`
3. Build an Android file you can install and share for testing:
   `npx eas-cli@latest build --profile preview --platform android`

Publishing in the stores needs paid Google Play and Apple developer accounts.
Before that, confirm the app ID `com.vitalsgo.app` in `app.json`: it cannot be
changed after publishing.

## Before real patients

Finish the open items in [security.md](security.md): virus scanning, an approved
privacy policy, two-step login for staff and an independent security review.
