# Mobile security

- Enforce authentication, authorization, ownership, and patient consent in the
  API. Client-side route guards are not security controls.
- Failed sign-ins are limited per email in API memory. The count resets on
  restart and is not shared between instances; move it to a shared store, and
  add per-client limits at the edge, before running more than one instance or
  going to production.
- Keep medical records private; request only authorized metadata and use
  short-lived transfer links where supported.
- Never put secrets, OTPs, or private medical content in the app bundle or
  logs. Use synthetic data during development.
- Treat availability and booking state as unconfirmed until returned by the
  authoritative service; label simulated data clearly.
