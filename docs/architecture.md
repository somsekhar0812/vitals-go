# VitalsGo architecture

The pnpm workspace contains the traveler web app (`apps/traveler-web`), native
traveler app (`apps/mobile`), staff portals, NestJS API, and shared contracts.
The mobile app uses Expo Router: route files are in `app/`; reusable native
components, navigation helpers, services, hooks, theme, types, and utilities
belong in `src/`. Reuse `packages/contracts` for API types; do not duplicate
shared contracts in the mobile app.

Medical records remain private by default. The server enforces identity,
authorization, ownership, and consent. Development data must be synthetic.
Provider and accommodation availability is not live unless an authoritative
integration confirms it.
