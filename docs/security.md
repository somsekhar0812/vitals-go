# Mobile security

- Enforce authentication, authorization, ownership, and patient consent in the
  API. Client-side route guards are not security controls.
- Keep medical records private; request only authorized metadata and use
  short-lived transfer links where supported.
- Never put secrets, OTPs, or private medical content in the app bundle or
  logs. Use synthetic data during development.
- Treat availability and booking state as unconfirmed until returned by the
  authoritative service; label simulated data clearly.
