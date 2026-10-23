# VitaGen Promotional Period

The backend controls the all-free period. The existing Stripe configuration,
paid document access, AI services, templates and PDF renderer remain in place.
No user account or per-user trial is added.

## Settings

Set these environment variables on the backend:

```dotenv
VITAGEN_PROMO_ENABLED=true
VITAGEN_PROMO_STARTS_AT=
VITAGEN_PROMO_ENDS_AT=2027-01-01T00:00:00+01:00
VITAGEN_CURRENCY=chf
VITAGEN_PRICE_CENTS=199
STRIPE_PRICE_ID=
VITAGEN_FREE_CHECKOUT=false
```

- `true` enables the promotion; `false` restores the normal free/premium rules.
- An empty start begins immediately.
- All features are free through 31 December 2026 in Switzerland. At midnight on
  1 January 2027 (23:00 UTC on 31 December), premium PDFs return to paid checkout
  at CHF 1.99 each. Basic/free templates without premium features remain free.
- If the end variable is absent, the same Swiss year-end deadline is used.
  An explicitly empty end still means indefinite access; use the value above
  for this campaign rather than leaving it blank.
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

## Changing the Price in Railway

1. Open the client's Steini workspace, project `athletic-perception`, service
   `motivation-backend`, environment `production`, then **Variables**.
2. Apply the settings above. Remove `STRIPE_PRICE_ID` or leave it empty so Checkout
   uses `VITAGEN_PRICE_CENTS`. Do not change any secret keys.
3. Deploy the updated backend code and apply the variable changes. Upload the
   updated frontend files to Hosttech as well.
4. Check `GET /vitagen/config`: promotion should be active, `endsAt` should be
   `2026-12-31T23:00:00.000Z`, and pricing should be `199` / `chf`.

To change the price later, change `VITAGEN_PRICE_CENTS` and redeploy: `199` means
CHF 1.99, `299` means CHF 2.99. Page prices are read from the same backend setting.
No Stripe product editing is needed with inline pricing. If you deliberately use
`STRIPE_PRICE_ID`, create a new **one-time CHF price** in Stripe with the matching
amount, then update both variables. A mismatched Price ID is rejected before
checkout so users cannot accidentally be charged the old price.

Stripe references: [Checkout Session pricing](https://docs.stripe.com/api/checkout/sessions/create)
and [managing prices](https://docs.stripe.com/products-prices/manage-prices).

Completed payments retain their original price snapshot. Paid legacy VitaGen
sessions at CHF 9.90 / 9.99 remain valid for their original bound document;
unpaid sessions and mismatched documents remain blocked.

## Local Review

The ignored local `.env` enables this promotion through Swiss year-end 2026,
with the normal premium price set to CHF 1.99.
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
