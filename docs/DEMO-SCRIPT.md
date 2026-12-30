# VitalsGo demo script

**Time:** about 7 minutes. **Story:** a traveler asks for a heart appointment
in Mumbai, the hospital confirms it, and the traveler shares a test report.

## Before you start

1. Start the API, traveler website and hospital portal. See the
   [README](../README.md).
2. Run `pnpm db:seed` so there are appointment times to book.
3. Open each app in its own browser tab and sign in:

| App | Address | Email | Password |
| --- | --- | --- | --- |
| Traveler | http://localhost:3000 | `demo@vitalsgo.test` | `SAMPLE_TRAVELER_PASSWORD` in `apps/api/.env` |
| Hospital | http://localhost:3002 | `provider@harborview.sample.vitalsgo.test` | `SAMPLE_STAFF_PASSWORD` in `apps/api/.env` |

4. For step 5, set up Cloudflare R2 (see the [runbook](RUNBOOK.md)) and have a
   made-up PDF ready. Without R2, skip step 5.

These are sample accounts for your own computer only. Five wrong passwords block
an email for up to 15 minutes, so sign in before people arrive.

**Optional clean start:** `pnpm --filter @vitalsgo/api db:reset-demo` permanently
deletes **all** appointments, stay requests and access history in the database
set in `apps/api/.env`. Use it only on your local demo database.

## The demo

### 1. Introduce it (30 seconds)

Show the traveler **Home** screen.

> "People who travel for treatment juggle calls, bookings and paper reports.
> VitalsGo brings them together. The hospitals you'll see are samples."

### 2. Request an appointment (2 minutes)

1. Click **Explore** in the bottom bar and scroll to **VitalsGo pilot
   hospitals**.
2. On **Harborview Medical Centre (Sample)**, click **View hospital & book**.
3. Choose **Dr. Asha Rao**, then **Choose a time**.
4. Pick a date and time, then **Continue**.
5. For the reason, type `Heart check-up`, then click **Review details**.
6. Tick the box and click **Submit request**.

> "It says *not confirmed*. We never tell a patient something is booked until
> the hospital agrees."

### 3. The hospital confirms (1 minute)

1. Go to the hospital tab and refresh the page.
2. Open **Appointments** and find the new request.
3. Choose **Confirm** in the Update column.

### 4. The traveler sees it (1 minute)

1. Go back to the traveler tab and open **My Journey**. Click **Refresh** if
   needed.
2. Point out the **confirmed** status, **Reschedule** and **Cancel
   appointment**.

> "If the traveler changes the time, it goes back to the hospital to confirm
> again."

### 5. Share a report (2 minutes)

1. In the traveler tab, open **Medical Locker** and click **Add document**.
   Choose your made-up PDF.
2. Click **Share with a hospital**. Choose Harborview, a reason and **24
   hours**, tick the box, then click **Share document**.
3. In the hospital tab, open **Shared records** and click **Download**.
4. Back in the traveler tab, click **See when it was viewed**, then **Stop**.
5. In the hospital tab, open **Shared records** again: the document is gone.

> "The patient decides who sees a report and for how long, and can see when it
> was opened."

### 6. Close (30 seconds)

> "Booking and sharing both work. Next we want one hospital to try it with us."

## Be careful with

- **Medical Locker:** use a made-up file. Virus scanning, the privacy policy and
  an independent security review are still to do.
- **Use my location:** this lists real hospitals from Google that cannot be
  booked. It needs a Google key and internet, and may cost money.
- **Emails:** the sample accounts never receive email. To show one, sign up with
  your own address and confirm it first.

## Questions people may ask

| Question | Answer |
| --- | --- |
| Are these real hospitals? | No, the bookable ones are samples. We are looking for a first partner. |
| Is medical data safe? | Files are in private storage, and patients control sharing. We will not take real records until scanning, legal and security reviews are done. |
| Is it connected to ABHA/ABDM? | Not yet. Hospitals enter doctors themselves, and we approve each one. |
| Can people pay? | Not yet. |
| What about emergencies? | VitalsGo is not an emergency service. The Emergency screen shows numbers to call. |

## If something goes wrong

| Problem | Fix |
| --- | --- |
| No times on a date | Pick another date, or run `pnpm db:seed` |
| "You already have an appointment at that time" | Pick another time, or cancel the earlier one |
| Sign-in says too many attempts | Wait, or restart the API |
| "Medical file storage is not set up" | Add the R2 settings and restart the API, or skip step 5 |
| Pages load but have no data | Check Docker and the API: http://localhost:3001/api/health/ready |

## Ask at the end

1. What would you use this for?
2. What was confusing?
3. What is missing before you would use it?
