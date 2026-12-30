# Put VitalsGo online

Each part is hosted separately and can be updated on its own. This is the free
setup, for testing with made-up data.

| Part | Folder | Where | Update it |
| --- | --- | --- | --- |
| Mobile website | `apps/traveler-web` | Cloudflare `vitalsgo-web` | `pnpm cloud:web` |
| Hospital portal | `apps/provider-portal` | Cloudflare `vitalsgo-hospital` | `pnpm cloud:hospital` |
| Admin portal | `apps/admin-portal` | Cloudflare `vitalsgo-admin` | `pnpm cloud:admin` |
| API (backend) | `apps/api`, `render.yaml` | Render `vitalsgo-api` | Automatic after a push to `main` that passes its checks |
| Database | `apps/api/prisma` | Neon | `pnpm cloud:database` |
| Medical files | - | Cloudflare R2, private | - |
| Email | - | Resend | - |
| Mobile app | `apps/mobile` | Expo | Step 6 |

**Limits of the free setup:** Render stops the API after 15 minutes without
visitors, and waking it takes about a minute; the websites show a "starting"
message. Resend sends up to 100 emails a day. Neon allows 1 GB and 100 compute
hours a month.

## 1. Cloudflare

Connect this computer. A browser window opens for you to approve:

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

Save it as `DATABASE_URL` in `apps/api/.env.production`, which Git ignores. Then
create the tables:

```bash
pnpm cloud:database
```

**Do not run `pnpm db:seed` on the live database.** It adds sample hospitals and
logins, and refuses unless you force it.

## 3. Email: Resend

1. At [resend.com](https://resend.com), open **Domains**, add your domain and
   create the DNS records it shows. Wait until it says **Verified**.
2. Open **API Keys** and create a key with **Sending access** only.

Until a domain is verified, `MAIL_FROM` can be `VitalsGo <onboarding@resend.dev>`,
but Resend then delivers only to your own Resend account address.

## 4. API: Render

1. In the [Render dashboard](https://dashboard.render.com), choose **New,
   Blueprint**, and connect the GitHub repository. Render reads `render.yaml`.
2. Fill in the values it asks for:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | The address in `apps/api/.env.production` |
| `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` | Your R2 values |
| `SMTP_PASSWORD` | Your Resend API key |
| `MAIL_FROM` | `VitalsGo <no-reply@yourdomain.com>` |

3. Choose **Deploy Blueprint** and wait for **Live**. Open its address with
   `/api/health/ready` at the end. It should say `"ok"`.

Email uses port 2587 because Render's free plan blocks the usual ones.

## 5. Websites

Add the API's address to `apps/api/.env.production`:

```
API_ORIGIN=https://YOUR-API.onrender.com
```

Then run these one at a time:

```bash
pnpm cloud:check
```

```bash
pnpm cloud:first-admin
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

To check it: create an account with your own email, add a hospital and a staff
login in the admin portal (see the [runbook](RUNBOOK.md#add-a-real-hospital)),
then book, confirm and cancel a visit from a real phone.

**Your own domain:** the sites run on `homexfashions.com` (travelers),
`hospital.homexfashions.com` and `admin.homexfashions.com`. The addresses are in
`routes` in `infrastructure/cloudflare/*.wrangler.jsonc`, and publishing a site
connects them. To change the domain, edit those files, `APP_URL` in `render.yaml`
(used for links in emails) and `apps/mobile/eas.json`, then publish the sites and
build the app again. The `workers.dev` addresses stay on for apps already installed.

**To undo a website update:** `pnpm --filter @vitalsgo/cloudflare exec wrangler rollback -c web.wrangler.jsonc`
(or `hospital`, `admin`). On Render, use **Rollback** on an earlier deploy. This
does not undo database changes.

## 6. Mobile app

The app is linked to the Expo project
[vitals-go](https://expo.dev/accounts/omsekhar08s-team/projects/vitals-go). It
uses the mobile website's address, set in `apps/mobile/eas.json`; change it there
when the domain changes, then build again.

Sign in once, then build an Android file you can install and share for testing:

```bash
pnpm app:login
```

```bash
pnpm app:android
```

Publishing in the stores needs paid Google Play and Apple developer accounts.
Before that, confirm the app ID `com.vitalsgo.app` in `app.json`: it cannot be
changed after publishing.

## Before real patients

Finish the open items in [security.md](security.md): virus scanning, an approved
privacy policy, two-step login for staff and an independent security review.

## Moving the API to Cloudflare later

This needs the Workers Paid plan (from $5 a month; see the
[prices](https://developers.cloudflare.com/containers/platform/pricing/)). It is
already built: add the settings listed in `scripts/cloud.mjs` to
`apps/api/.env.production`, run `pnpm cloud:api`, and turn on the `services` line
in the three website files in `infrastructure/cloudflare`.
