# VitalsGo demo script

**Time:** about 7 minutes. **Story:** a traveler asks for a heart appointment
in Mumbai, the hospital confirms it, and the traveler arranges a stay nearby.

## Before you start

1. Start the API, traveler website, hospital portal and property portal. See the
   [README](../README.md).
2. Run `pnpm db:seed` so there are appointment times to book.
3. Open each app in its own browser tab and sign in:

| App | Address | Email | Password |
| --- | --- | --- | --- |
| Traveler | http://localhost:3000 | `demo@vitalsgo.test` | `DemoTraveler123` |
| Hospital | http://localhost:3002 | `provider@harborview.sample.vitalsgo.test` | `ProviderDemo123456` |
| Property | http://localhost:3004 | `staff@groveresidency.sample.vitalsgo.test` | `ProviderDemo123456` |

These are sample accounts for your own computer only. Five wrong passwords block
an email for up to 15 minutes, so sign in before people arrive.

**Optional clean start:** `pnpm --filter @vitalsgo/api db:reset-demo` permanently
deletes **all** appointments, stay requests and audit history in the database
set in `apps/api/.env`. Use it only on your local demo database.

## The demo

### 1. Introduce it (30 seconds)

Show the traveler **Home** screen.

> "People who travel for treatment have to arrange the hospital, the appointment
> and the stay separately. VitalsGo brings them together. The hospitals and
> stays you'll see are samples."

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

### 5. Arrange a stay (1.5 minutes)

1. In **My Journey**, click **Find a place to stay**.
2. On **Grove Residency (Sample)**, click **View stay**, then **Request this
   stay**.
3. Choose dates and guests, then click **Submit stay request**.
4. In the property tab, refresh and open **Reservations** to show the request.

### 6. Bring it together (30 seconds)

In the traveler tab, open **My Journey**, then **Trip overview**.

> "The appointment and the stay are now one trip."

### 7. Close (30 seconds)

> "The booking flow works. Next we want one hospital and one property to try it
> with us."

## Be careful with

- **Medical Locker:** call it a preview. Files are not uploaded or shared. Do
  not add a real medical file.
- **Use my location:** this lists real hospitals from Google that cannot be
  booked. It needs a Google key and internet, and may cost money.
- **Notifications:** these are samples. Nothing is sent.

## Questions people may ask

| Question | Answer |
| --- | --- |
| Are these real hospitals? | No, the bookable ones are samples. We are looking for a first partner. |
| Is medical data safe? | We don't store medical files yet. That needs secure storage, consent controls and a security review first. |
| Is it connected to ABHA/ABDM? | No. |
| Can people pay? | Not yet. |
| What about emergencies? | VitalsGo is not an emergency service. The Emergency screen shows numbers to call. |

## If something goes wrong

| Problem | Fix |
| --- | --- |
| No times on a date | Pick another date, or run `pnpm db:seed` |
| "You already have an appointment at that time" | Pick another time, or cancel the earlier one |
| Sign-in says too many attempts | Wait, or restart the API |
| Pages load but have no data | Check Docker and the API: http://localhost:3001/api/health/ready |

## Ask at the end

1. What would you use this for?
2. What was confusing?
3. What is missing before you would use it?
