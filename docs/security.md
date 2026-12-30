# Security

## Rules

- Enforce authentication, authorization, ownership, and patient consent in the
  API. Client-side route guards are not security controls.
- Keep medical records private; request only authorized metadata and use
  short-lived transfer links.
- Never put secrets, emailed links, or private medical content in the app
  bundle or logs. Use synthetic data during development.
- Treat availability and booking state as unconfirmed until returned by the
  authoritative service; label simulated data clearly.

## What is in place

| Area | Protection |
| --- | --- |
| Sign-in | 5 failures per email in 15 minutes, counted in PostgreSQL, so it survives restarts and covers every API instance |
| Clients | 50 sign-in or sign-up attempts per address in 15 minutes, only when `TRUST_PROXY_HOPS` is set correctly |
| Email links | One use, short life, stored as hashes, and kept after `#` so servers never see them |
| Staying signed in | Travelers stay signed in until they sign out, or do not use VitalsGo for 90 days. Staff and administrators are signed out after 14 days. Phones save a sign-in key in secure storage, never the password |
| Password reset | Same answer for known and unknown emails; ends every session |
| Files | Private bucket, content check, 10 MB and 50-document limits, random names, forced download, 60-second links |
| Sharing | Only a hospital with an appointment, named documents, an end date, checked on every request |
| Access history | Written before a file link is given, and shown to the traveler |
| Doctors | Hidden and not bookable until an administrator approves; a changed name or registration needs approval again |
| Account deletion | Needs the password; files go first, so a storage failure changes nothing |
| Emails | Appointment details go only to confirmed addresses, never with the visit reason |

## Review of 30 December 2026

This was a review by the development assistant, not an independent audit.

Fixed: the file upload library and other web server packages had known flaws and
were upgraded; two people changing one booking at once now get a clear retry
message; API documentation is off when `NODE_ENV=production`.

Still open, before real patient data:

- **No virus scan.** Files are limited to PDF, JPG and PNG, but a PDF can still
  be harmful to the person who opens it.
- **Sign-in tokens are in browser storage.** A script injection flaw could read
  them. Moving to `HttpOnly` cookies and adding a content security policy is
  the next hardening step.
- **No two-step verification**, including for hospital staff and administrators.
- **A person can be locked out for up to 15 minutes** by someone else entering
  wrong passwords. Password reset clears the lock.
- **Older packages.** NestJS 10 and Zod 3 have advisories fixed only in new major
  versions. The remaining Prisma ones are in its command-line tools. The mobile
  app's build tools also have advisories.
- **Some records are kept.** A deleted file keeps its title until the account is
  deleted. After account deletion, visit dates and the access history stay
  without a name. Backups are not covered. Agree the retention periods with your
  lawyer.
- **Staff logins cannot be removed in the portal yet.** Do it in the database
  when someone leaves a hospital.
- An independent penetration test has not been done.
