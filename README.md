# Philly Fades Buzz Boxx

Premium traveling-barber site for **Philly Fades Haircuts LLC d/b/a Philly Fades Buzz Boxx**, led by Mike Webb Jr. Home visits and memberships are the product. Community and corporate events are next. Every home visit is dispatched from **Barbers on Broad, 1220 N Broad St Ste 3, Philadelphia, PA 19121**.

Next.js (App Router) and Tailwind CSS. Deploy on Vercel with no extra config. Supabase stores bookings (the dispatch log), membership signups, event inquiries, community referrals, and institutional vendor intake. Stripe is not connected.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

The site builds and renders when the env vars are empty. Forms then show a “not configured” message instead of failing the build.

## Environment variables

| Name | Where |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key. Reads published content and signs people in. It cannot write any table. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Required: every form and webhook saves with it. Never prefix it with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata, the sitemap, and JSON-LD. |
| `GOOGLE_CLIENT_ID` | OAuth client for the desk Google account. |
| `GOOGLE_CLIENT_SECRET` | Server only. Paired with the client id. |
| `GOOGLE_REFRESH_TOKEN` | Optional. Server only. Leave it unset and press Connect Google on admin Account instead; that token is stored in the `google_connection` table. If set, it wins. |
| `GOOGLE_CALENDAR_ID` | Calendar that receives visits. Defaults to `primary`. |
| `DESK_NOTIFY_EMAIL` | Where the desk copy of a visit email goes. |
| `TWILIO_ACCOUNT_SID` | Twilio account for visit texts. |
| `TWILIO_AUTH_TOKEN` | Server only. Paired with the account SID. |
| `TWILIO_FROM_NUMBER` | Sending number in E.164 (`+1...`). Or set `TWILIO_MESSAGING_SERVICE_SID` instead. |

There are no Stripe keys. Do not add them until `lib/payments.ts` is implemented.

A home visit or membership visit is also written to Google Calendar, and Gmail sends a note to the client and the desk, once Google is connected. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, add `https://<site>/admin/google/callback` (with the admin base path, if it is changed) to the OAuth client's authorized redirect URIs, apply `supabase/migrations/20261212060000_google_connection.sql`, then press Connect Google on admin Account from the production site. Publish the OAuth app (not Testing), or Google ends the connection after 7 days. A later confirmation, move, or cancellation updates that same event. Apply `supabase/migrations/20261201140000_google_visit.sql` so the event id is stored with the visit. The form still saves when Google is not set.

## Apply the database migration

The schema lives in `supabase/migrations/20261115120000_intake_and_dispatch.sql`.

With the Supabase CLI, linked to the project:

```bash
supabase db push
```

Or paste the file into the Supabase SQL editor and run it once.

RLS is on for every table. The public key can read published content only and cannot insert, so every form goes through the server's validation. The service role, used only on the server (`getSupabaseAdmin()` in `lib/supabase.ts`), bypasses RLS. Signed-in admins read and write through `is_admin()` policies.

### Tables

- `bookings` — home-visit requests and the dispatch log (client, date and time, address, demographic category, fee/plan, status).
- `membership_signups` — recurring home-visit plans, stored as `pending_payment`.
- `event_inquiries` — community, corporate, and private event requests.
- `community_referrals` — program intake, including Sponsor a Cut, shelter, school, caregiver, and veteran requests.
- `vendor_intakes` — foundations, agencies, and other institutional partners.
- `staff`, `contacts`, `campaigns` — event staff with their skills, uploaded contacts with opt-outs, and sent promos. Apply `supabase/migrations/20261219010000_staff_and_engage.sql`.

## Admin

**Events.** Staff (admin Events, Staff) lists each person's cell and skills: barber, cosmetology, nails, eyebrows, massage. When an event request comes in from the site or is entered for an event host, everyone taking gigs with a matching skill and automatic offers on gets a text with the date, area, guest count, skills and nail tech count, but not the client's name or contact. The needed skills come from the request's Services line. Offer to staff on a request page sends it by hand with any skills you pick. Nobody gets the same event twice.

**Engage.** Admin People, Engage sends a promo by text (Twilio), email (the connected Google account) or both to every client and uploaded contact, once each, skipping opt-outs. Upload contacts takes an iPhone or Android .vcf export or a CSV with a header row. Texts end with "Reply STOP to opt out"; Twilio blocks numbers that replied STOP. Emails end with a reply-to-unsubscribe line; use Opt out on the page when someone asks. Personal Gmail sends about 500 emails a day.

Mike can open the sign-in by going to `/admin/login` and bookmarking it. That address works from the keyboard. A 1.5 second press on the footer logo is only an extra way in, and it is not the protection. The protection is the admin list, the rate limit, and passkeys.

The `next` parameter on the login page is accepted only when it is a same-site admin path. Anything else, including another website, is ignored.

Production needs `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` on the Production target, not only Preview. `ADMIN_DEVICE_SECRET` is read when a deployment starts, so add it before the deploy that should remember devices.

## Vercel

Import the repo. Framework preset is Next.js. Add the env vars above to Production and Preview, then deploy. No `vercel.json` is required. Set the env vars before the first production build so the “configured” banner matches the live project. Server actions re-check the env at request time.

## Membership billing

A membership is a monthly Stripe subscription. The person has to check the renewal terms before checkout. Stripe Checkout collects the card. The site does not store the card number. Invoice, voucher, and single home visits are not sent to Stripe.

Set `STRIPE_RESTRICTED_KEY` and `STRIPE_WEBHOOK_SECRET`, then apply `supabase/migrations/20261201143000_stripe_memberships.sql`. Point the webhook at `/api/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`, `charge.dispute.created`, `charge.refunded`, and `radar.early_fraud_warning.created`. Turn on the Stripe customer portal so `/memberships/billing` can cancel a plan.

A paid subscription is `active`. A failed payment, dispute, or fraud warning pauses new visits. Cancellation stops the next charge. Sales tax is not collected until a tax registration is active. Do not turn on Stripe Tax before that.

## Still to confirm

Membership prices in `content/pricing.ts` are the rates shown on the site. Confirm them with the client before treating them as final. Event dates are not priced on the site; Mike prices them after an inquiry. The public phone, email, and the from-$100 home-visit price live in `content/site.ts`. The default canonical host is `https://phillyfadesbuzzboxx.com` unless `NEXT_PUBLIC_SITE_URL` is set. The PDFs in `public/docs/` are stand-ins.

## Scripts

```bash
npm run dev
npm run build
npm run lint
```
