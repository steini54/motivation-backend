# VitaGen Promotional Period

The backend controls the all-free period. The existing Stripe configuration,
paid document access, AI services, templates and PDF renderer remain in place.
No user account or per-user trial is added.

## Settings

Set these environment variables on the backend:

```dotenv
VITAGEN_PROMO_ENABLED=true
VITAGEN_PROMO_STARTS_AT=
VITAGEN_PROMO_ENDS_AT=
```

- `true` enables the promotion; `false` restores the normal free/premium rules.
- An empty start begins immediately.
- An empty end keeps the promotion active until it is disabled.
- For a schedule, use ISO 8601 timestamps including a timezone, for example:

```dotenv
VITAGEN_PROMO_ENABLED=true
VITAGEN_PROMO_STARTS_AT=2026-10-21T00:00:00Z
VITAGEN_PROMO_ENDS_AT=2026-11-21T00:00:00Z
```

`Z` means UTC. An explicit offset, such as `+01:00`, is also supported.
The start is inclusive and the end is exclusive. Invalid dates or a reversed
period prevent startup so a broken schedule cannot silently change pricing.
Restart the backend after changing settings. Scheduled boundaries take effect
automatically without another restart or frontend upload.

## Behavior

- During an active promotion, all templates, styles, AI text and AI photos can
  be used in watermark-free PDFs without opening Stripe Checkout.
- The backend checks the period for every download authorization and protected
  AI photo request. Browser storage cannot enable a promotion.
- Promo downloads never become permanent paid entitlements. When the period
  ends, premium documents require payment again; existing paid access is retained.
- Drafts, uploaded photos, generated content and signatures remain saved.
- AI generation limits and rate limits remain in effect. AI provider usage still
  incurs the existing API costs.
- The frontend gets status from `GET /vitagen/config` with caching disabled.
- A small dismissible announcement appears on the Syntext homepage and VitaGen
  entry/editor pages while the promotion is active. It shows no dates, follows
  DE/EN, and appears once per tab session. Its dismissal flag does not grant
  document access. It does not appear in standalone previews or checkout returns.
  Labels refresh while the page is open and when returning to it. The server's
  clock decides the period, including when the user's device clock is incorrect.
- A checkout request arriving after a promotion begins returns promo access
  rather than creating a Stripe session. Already open Stripe sessions are not changed.

## Local Review

The ignored local `.env` enables an immediate promotion without an end date.
Start the existing server with `npm start`, then open:

- <http://localhost:3000/bewerbungs-generator/lebenslauf/lebensformular.html>
- <http://localhost:3000/bewerbungs-generator/motivation/formular.html>

Local pages use their own origin for AI, promo status and checkout requests.
Production pages continue to use the existing Railway backend.
To review normal payment behavior locally, set `VITAGEN_PROMO_ENABLED=false`,
restart the server and reload the page. Do not use live payment credentials
for a real charge during local review.

Production deployment and the landing-page/SEO work are separate from this
first implementation step. No production settings are changed by local testing.
