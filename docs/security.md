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
| Two-step sign-in | Optional for everyone: a code from an authenticator app, used once, 5 wrong tries in 15 minutes. Secrets are encrypted with `TWO_FACTOR_KEY`; recovery codes are stored as hashes |
| Websites | The sign-in key is in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie, separate for each website, and works only with a header other sites cannot send. A content security policy allows only the site's own scripts |
| Clients | 50 sign-in or sign-up attempts per address in 15 minutes, only when `TRUST_PROXY_HOPS` is set correctly |
| Email links | One use, short life, stored as hashes, and kept after `#` so servers never see them |
| Staying signed in | Travelers stay signed in until they sign out, or do not use VitalsGo for 90 days. Staff and administrators are signed out after 14 days. Phones save a sign-in key in secure storage, never the password |
| Password reset | Same answer for known and unknown emails; ends every session |
| Files | Private bucket, content check, 10 MB and 50-document limits, random names, forced download, 60-second links |
| PDF check | Always on: PDFs with scripts, commands, attached files or a password are refused. This is not a virus scan |
| Virus scan | Built, off until `CLAMAV_HOST` is set. Then a file that is infected, or cannot be scanned, is refused |
| Health card | A random link that works for 15 minutes, shows only chosen details and never documents; each opening is recorded |
| Phone notifications | Never name a hospital, doctor, time or person; they stop when the person signs out |
| Reviews | One for each completed visit, checked by VitalsGo, shown without a name or date |
| Staff logins | An administrator can remove one; it stops working at once and the access history is kept |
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

- **No virus scanner is connected.** The code is ready and was tested with a
  stand-in, not with a real ClamAV server.
- **Two-step sign-in is a choice.** Decide whether administrators and hospital
  staff must use it. An administrator who loses both phone and recovery codes
  needs the row in `two_factor` removed from the database.
- **A person can be locked out for up to 15 minutes** by someone else entering
  wrong passwords. Password reset clears the lock.
- **Older packages.** NestJS 10 and Zod 3 have advisories fixed only in new major
  versions. The remaining Prisma ones are in its command-line tools. The mobile
  app's build tools also have advisories.
- **Some records are kept.** A deleted file keeps its title until the account is
  deleted. After account deletion, visit dates and the access history stay
  without a name. Backups are not covered. Agree the retention periods with your
  lawyer.
- An independent penetration test has not been done.
