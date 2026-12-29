# Philly Fades Buzz Boxx design guide

This is the design system for the public site and the admin desk. The redesign was made directly in code, so the code is the source of truth. This file says what the rules are and where each one lives. Update it when you change a token or add a component.

There are two surfaces with one shared identity:

- **The public site** is dark, black and gold, with frosted glass panels over a dimmed photo of Mike's work.
- **The admin desk** uses the same dark glass, logo and brand yellow, at a denser working size (14px text, 36px controls).

## 1. Colors

### Public site (dark)

Tokens are in `app/globals.css` under `@theme inline`. Use them as Tailwind classes (`bg-ink`, `text-gold`, `border-line` and so on).

| Token | Value | Used for |
| --- | --- | --- |
| `ink` | `#0b0b0c` | Page background, text on gold buttons |
| `card` | `rgb(30 30 32 / 0.55)` | Frosted card fill (`bg-card`) |
| `line` | `rgb(255 255 255 / 0.1)` | Hairline borders and rules |
| `gold` | `#f8c800` | Eyebrows, step labels, icon tiles, hover borders |
| `sun` | `#f8c800` | Primary buttons, focus ring, selection, checkbox accent. Hover on solid buttons is `#ffd633` |
| `soft` | `rgb(245 243 238 / .74)` | Secondary text: lead paragraphs, list and card body text |
| `muted` | `#a8a6a1` | Tertiary text: fine print, legal lines, notes |
| Body text | `#f5f3ee` | Default text color |
| Error border | `#ffb4b4` | Inputs with `aria-invalid="true"` |

The brand yellow is `#F8C800`, the same yellow as the logo and the van graphics. `gold` and `sun` are both set to it, so every yellow on the public site matches. Don't add another yellow. Use solid yellow fills for the main call to action on a screen, not for decoration. Never color a word inside a headline yellow; headlines are plain white. Body text uses only `text-white`, `text-soft` and `text-muted`, never ad hoc `text-white/65` style grays.

**Logo.** The logo is `/images/logo.webp` (transparent background), set as `logo` in `content/site.ts` and drawn by `Logo` in `components/Logo.tsx`. The favicon is `app/icon.png` and `app/apple-icon.png`, and link previews use `/images/og-logo.jpg` (`ogImage`). Regenerate all three from the same source file when the logo changes. `Logo` asks for `sizes="128px"` (its widest use, the footer), so phones load the 384px file, not the 640px one.

### Admin desk

Admin uses the public tokens above (`ink`, `card`, `line`, `gold`, `sun`, `soft`, `muted`) as Tailwind classes. There is no separate admin palette. Amber `#ffb547` marks missing compliance fields, and `#ff8a80` is for cancel and revoke.

**Status colors.** Each color has one job. Don't add a new color for a single page. The status mapping is in `statusTone()` in `components/admin/design.ts`.

| Tone | Background / text | Statuses |
| --- | --- | --- |
| attention | `sun` at 15% / `sun` | new, requested, pending payment |
| good | `#7ee2a8` at 15% / `#9ff0c1` | confirmed, scheduled, active, published |
| quiet | white at 10% / `soft` | completed, paid |
| muted | outline only | anything else (cancelled, dispatched, paused) |

**Service type colors.** Home visit cards are colored by the kind of visit. These are set in `serviceStyle` in `lib/admin/clients.ts` and shown in a legend above the grid.

| Type | Bar | Chip | Meaning |
| --- | --- | --- | --- |
| Home visit | `sun` | `sun` at 15% / `sun` | Single paid home visit |
| Care plan visit | `#a796ff` violet | violet at 15% / `#c9bdff` | A visit on a client's recurring care plan |
| Caregiver or agency | `#6ed7c3` teal | teal at 15% / `#a6eadb` | Booked on someone's behalf, invoiced or by voucher |

The admin calendar uses the same colors: yellow for home visits, violet for care plan visits, blue `#7fb2ff` for events.

## 2. Typography

The fonts load in `app/layout.tsx` with `next/font/google`.

- **Display:** Space Grotesk (`font-display`). Use it for page titles, hero headings, dates on visit cards and big numbers.
- **Body:** Inter (`font-sans`). Public body text is `text-lg` at `leading-[1.6]`. Admin body text is `text-sm`.
- **Public type scale** (`@utility` classes in `globals.css`). Every public heading uses one of these and never a one-off size:

| Class | Size | Used for |
| --- | --- | --- |
| `type-display` | 40 to 72px | Home hero only (`PageHero display`) |
| `type-h1` | 36 to 60px | Every other page title (`PageHero`, `ProgramView`) |
| `type-h2` | 28 to 44px | Section headings (`SectionHeader`, `CtaBand`) |
| `type-h3` | 22px | Card, step, list-row and plan titles |
| `type-lead` | 18 to 20px, `soft` | The paragraph under a page title |
| `eyebrow` | 12px, uppercase, gold | The label above a heading (`Eyebrow`, `.step-label` in forms) |

- **Admin page title:** `font-display text-[2rem] leading-none tracking-tight` (`PageHeading` in `components/admin/ui.tsx`).
- Inputs are always 16px on the public site, so iOS does not zoom in on them.

## 3. Spacing, radius and layout

- **Radius:** pills (`rounded-full`) for buttons and chips. `rounded-2xl` (16px) for public cards and panels, and 24px for every admin panel and visit card (set in `globals.css`). `rounded-xl` (12px) for inputs and inner blocks. Admin inputs are 8px.
- **Card padding:** `p-6 md:p-8` on public cards and `p-4` on admin cards.
- **Grids:** admin card grids are `gap-3 sm:grid-cols-2 xl:grid-cols-3`.
- **Width:** public pages use `Container` in `components/ui.tsx`. Admin pages sit inside `AdminShell`, with a 240px sidebar on desktop.
- **Buttons:** minimum height 48px (`min-h-12`) on the public site and 36px in admin. Both are comfortable touch targets. In admin, the one main action on a screen (New booking, Add to calendar, the next visit step) is solid `sun` with ink text. Everything else is a ghost button: `border-white/20 bg-white/5`, gold border on hover.
- **Vertical rhythm:** every public section is `Section` (`py-16 md:py-28`). `Section ruled` adds a hairline on top to separate it from the one before. Page heroes are `pt-32 md:pt-44`. The footer link lists sit side by side on phones.
- **Phone layouts in admin:** the This week stat tiles stay three across. The month calendar shows only start times ("10a", "9:30a") in each day on phones, so a half-hour start fits a 45px cell, with the full slot and name from `sm` up. A closed day reads "Off" in gold beside the date on phones and "Closed" from `sm` up. The blackout list under the calendar shows "No dates added. Every day is open on the public forms." when empty.

## 4. Frosted panel recipe

Frosted glass only works if something real sits behind it. Both surfaces use a fixed photo, dimmed by a gradient, so text never sits on the bare photo.

| Class | Where | Recipe |
| --- | --- | --- |
| `.site-backdrop` | Public, behind everything | `backdrop.webp` (a 13 KB softened copy of `mike-work-02.webp`; the gallery keeps the original), covered by an ink gradient from 86% to 98% |
| `.panel` | Public feature panels | `rgb(30 30 32 / .55)`, `blur(20px) saturate(140%)`, inset top highlight, soft drop shadow |
| `.bg-card` | Public cards | Same blur as `.panel`, with only the inset highlight |
| `.form-surface` | Public intake and request forms | `rgb(22 22 24 / .94)`, almost solid so the backdrop photo never shows behind the fields. Muted text inside it is lifted to `#c9c6bf`. Inputs use a `white/7` fill with a `white/28` border |
| `.glass` | Header, ghost buttons | `rgb(14 14 15 / .62)`, `blur(22px) saturate(150%)` |
| `.admin-canvas` | Admin, behind everything | The same photo and ink gradient as `.site-backdrop`, fixed |
| `.glass` | Admin sidebar and top bar | Same as the public header |
| admin panels | `section.rounded-xl`, `.rounded-xl.bg-card`, `.rounded-2xl.bg-card` | The public `.panel` recipe with a 24px radius |
| `.frost-tint` + `.tint-single` / `.tint-care_plan` / `.tint-referral` | Admin visit cards | The same glass tinted with the booking type at 16 to 18%: yellow, violet `rgb(124 104 230)`, teal `rgb(47 160 140)`, with a matching border at 40 to 45% |

The rules:

- Keep the blur between 16 and 24px. Admin panels use 20px and a 24px radius.
- Visit card tints stay dark enough that white and `soft` text stay above 4.5:1. Don't make them brighter.
- Don't stack more than two frosted layers.
- Use glass sparingly in admin. Lists, filters, visit cards and actionable blocks get a panel. Read-only facts sit on the canvas. A client's page leads with contact as one row of tap-to-act pills (Call, Email, Map), then the stats in one ruled row, then eligibility as a wrapping grid beside the care plan.
- Use a 1px hairline border (`border-line`) rather than heavy shadows.
- Never use gradient text, glow effects, neon, emoji icons or decorative blobs. These were removed on purpose because they made the site look machine-made.

## 5. Components

### Public (`components/ui.tsx`, `components/forms.tsx`)

Every public page is built from these parts. Don't hand-build a hero, heading block, list or closing block on a page.

- **`Button`:** `solid` (sun fill, ink text; the one main action), `ghost` (glass, white border that turns gold on hover; the second action) or `link` (sun text with an arrow; a quiet third action). `tel:` and `mailto:` links render as plain anchors. Focus shows a 2px sun ring.
- **Booking label:** the booking action is always **"Book a visit"**, in the header, heroes and the closing band. The form's own submit stays "Confirm Appointment".
- **`PageHero`:** eyebrow, `type-h1` title, lead paragraph, `actions` and optional `media` (the van or a photo) on the right from `lg` up. `display` gives the home-page size.
- **`Section` / `SectionHeader`:** the section wrapper and its eyebrow, `type-h2` title, intro and optional `action` on the right.
- **`RuledList`:** the one list style for "a short list of things": ruled rows with a `type-h3` title and a sentence. `numbered` adds 01, 02; an `href` makes the row a link with an arrow. Below 640px the arrow moves to the end of the title (joined by a no-break space, so it never wraps onto a line by itself) and the arrow column goes away, so every row's text is the same full width.
- **`Steps`:** numbered how-it-works panels, three or four across. On phones the number sits beside the title to keep each panel short.
- **`MembershipGrid`** (`components/Offers.tsx`): the care plan cards, three across from `md`. With `swipe` (home page) phones get one swipeable row with the next card peeking, and under it "Swipe or tap to compare:" with a pill per plan ("The Rotation · $275", 36px tall) that jumps to that card; the Care plans page keeps the full stack, with the same pills above it on phones under "Jump to a plan:", so the third plan is one tap away instead of two screens down.
- **`Faq`:** native `details`/`summary` rows with a gold plus. No script.
- **`CtaBand`:** the closing panel at the end of every public page. The default offers "Book a visit" and the phone number; `partnership` offers "Partnership inquiry" and email; program pages pass `partnerHref` so that inquiry opens with their request type picked, like the hero button. Likewise `bookHref` lets an individual page open the intake with its qualifying reason picked. Phone numbers in body copy are always `tel:` links.
- **Links that open a new tab:** every public `target="_blank"` link ends with `<NewTabNote />` (`components/ui.tsx`), a screen-reader-only " (opens in a new tab)". `Button` with `external` adds it itself, so external buttons need nothing extra. Nothing changes visually.
- **`Card`:** frosted `bg-card`, hairline border, and a gold border on hover (`.lift`). Motion is turned off for reduced-motion users.
- **`Photo`:** a rounded, hairline-bordered photo frame. **`Prose`:** long text pages (terms, privacy, confirmations).
- **`Eyebrow`, `Actions`, `Container`:** small helpers.
- **`ProgramView`** (`components/ProgramView.tsx`): the one template for the individual service pages (Homebound seniors, Sensory-safe) and the partnership program pages (Veterans, Shelters, Schools). Content is in `content/programs.ts`. The checklist panel stays in view (sticky under the header) on desktop while the text column scrolls. On the individual pages it ends with a "Visits on a schedule? See care plans" link. A program's optional `bookHref` (default `/book`) feeds both "Book a visit" buttons: Sensory-safe opens `/book?reason=sensory_neurodivergent`, so the intake starts with that reason chosen; Homebound seniors opens plain `/book`, since seniors fit several reasons. The partnership pages end, just above the closing band, with an "Other partnerships" row of 44px outline pills linking to the other four program pages (from `programCards`), since a coordinator often runs more than one kind of program.
- **Partnerships list** (`app/(site)/programs/page.tsx`, "Who Mike works with."): each row is a link with a square photo, the name and who it serves, and a gold arrow. On phones the photo shrinks to 3.5rem and sits at the top, and the arrow moves to just after the name (like `RuledList`), so the text gets the width and the row still reads as a link.
- **Header:** logo, the five nav links (Who we serve, Care plans, Partnerships, Gallery, About), a call button and "Book a visit". The call button is a 44px phone icon, and shows the number from 1280px up; it hides below 370px so the header never overflows. On phones the menu adds the partnership pages, "Book a visit", the phone number and a "Client account" link last (to /account) with 44 to 48px rows, and closes after a link is followed, on Escape, or on a tap outside it.
- **About, Host shop section:** two ghost buttons, the in-shop chair link and "Directions to the shop" (Google Maps, `site.dispatchMapUrl`).
- **Footer:** contact and the dispatch shop (the address opens Google Maps through `site.dispatchMapUrl`), a Home visits column (`serviceLinks`) and a Partnerships column (`communityLinks`), then the license disclaimer, the in-shop chair link and the copyright line.
- **The van:** use `van` from `content/site.ts`, the van cut out on a transparent background (`/images/van-cutout.webp`), at its natural size with `h-auto w-full`. Never crop it into a frame. `vanPhoto` (the full photo with the skyline) is only for link previews and structured data.
- **`ComplianceNotice`:** the State Board statement and the homebound eligibility note. The wording comes from `content/compliance.ts`. It goes at the very bottom of Who we serve, Care plans and Book, never at the top.
- **Booking and care plan forms:**
  - Step 1 is the eligibility intake: qualifying reason, address type and attestation.
  - Step 2 stays disabled until Step 1 is complete.
  - A signed-in client (account set up) gets the form filled from their saved profile: reason, address type, name, phone, email and address (`bookingDefaults` in `lib/accounts.ts`). The attestation still has to be checked each time. Visitors without a Supabase session cookie get the blank form with no auth call; the filled copy streams in behind a `Suspense` whose fallback is the blank form. A saved street address does not open suggestions on load.
  - Under Phone and Email, a muted line says either one is enough: "Give a mobile number or an email, so Mike can confirm the visit. A mobile also gets text updates." Both inputs point to it with `aria-describedby`, matching the server rule in `lib/validators.ts`.
  - Under the care plan select, one muted line gives the chosen plan's summary (from the catalog, so it matches its card) and a "Compare plans" link to that card on `/memberships`; with no plan chosen it reads "Not sure which plan fits? Compare plans".
  - The care plan form groups the first visit's date and time in a "First visit" box. Below 640px the box drops its side borders and padding (top and bottom rules only), so the date and time inputs are not clipped. Below 360px (iPhone SE), date and time stack on both forms. Below 768px, date and time inputs use 0.6rem side padding instead of 0.9rem (the `--field-px` variable in `globals.css`), so a picked "12/28/2026" and "10:00 AM" show in full.
  - The "Confirm Appointment" button is locked until the attestation box is checked.
  - Under the locked button, the note says what is missing ("Complete the eligibility intake first." or "Check the certification to confirm.") as a sun text button, 44px tall. Tapping it scrolls to and focuses the first thing to fix: the qualifying reason, then the address type, then the certification box. Booking and care plan forms both do this (`fixId` on `FormFoot` in `components/forms.tsx`).
  - The attestation box uses `.attest` (a sun-tinted outline).
  - The care plan billing checkbox names the chosen plan and its monthly price ("I agree that The Rotation costs $275 a month and renews every month until I cancel...") and links "Care plan terms".
  - Free-text fields (names, email, phone, address, organization, notes) carry a `maxLength` equal to what the server keeps (`fieldMax` in `lib/validators.ts`, read by `inputProps` and `AddressFields`), so a long note stops at the limit while typing instead of being cut off after sending.
  - After sending, the page scrolls back up to the result at the top of the form. "Request received" is bold, then what happens next, then "Questions? Call or text" with the phone link. `html` has `scroll-padding-top: 7rem` so jumps land below the sticky header.
  - No county question. The street address is enough.
  - The street address field suggests addresses as you type (`components/AddressFields.tsx`). Picking one fills city, state and ZIP. The list sits in the page flow under the field, never floating over other fields.
  - On phones, date and time share a row (date a little wider so "mm/dd/yyyy" fits), and State and ZIP share a row (ZIP 7rem). Street, unit and city stay full width. The closed-days note sits under the date and time row.
- **Page not found** (`app/not-found.tsx`): sits outside the site layout, so it brings the backdrop, a logo link home and the full footer itself (not the client Header, because Next ships this file with every route). The lead says the link may be old and links Mike's number; Back home and Book a visit follow.
- **Gallery page** (`app/(site)/gallery/page.tsx`): the hero has "Book a visit" and a ghost "Follow @… on Instagram", like the other page heroes.
- **Gallery photos** (`components/GalleryMasonry.tsx`): on phones, photos sit two across and Instagram posts span the full width; from `sm` up it is a 2 then 3 column masonry. The order is one post, then two photos (`pairPhotos` in `lib/gallery-order.ts`). Each portfolio photo is a button. Tapping it opens the photo large in a native `<dialog>` on an 88% black backdrop, with the alt text and "3 of 9" as a caption, then a yellow "Book a visit" pill (to `/book`), ← and → pills (Previous and Next photo, wrapping around) and a Close pill. On phones the caption sits above the pills so it gets the full width. The arrow keys also move between photos, and on phones a sideways swipe of 50px or more does too. The dialog itself shows no focus outline. Escape, the backdrop and Close all close it, and focus goes back to the photo. Instagram posts past the last photo pair wait behind a centered "Show N more Instagram posts" pill (44px), so phones don't get a long run of full-width posts; tapping it shows the rest. Grid photos ask for at most a 370px-wide image on desktop (the 3-column width inside `max-w-6xl`), and uploaded photos load lazily like the built-in ones.
- **Instagram posts** (`components/InstagramEmbed.tsx`, on Events and Gallery): the gold Instagram link card (icon, caption, "View on Instagram") shows in the post's 3:4 box until the embed loads, and stays if it never does. No empty black boxes.
- **Care plan billing** (`app/(site)/memberships/billing`): the email and phone form sits on a `.form-surface` panel like the other public forms. Labels say "Email on the care plan" and "Phone on the care plan". A failed lookup shows its reason as `role="alert"`, and under the button "Not sure which email or phone is on the plan? Call or text <phone>" links Mike's number.
- **Client sign-in** (`app/(site)/account/login/page.tsx`): the intro links Mike's number for an invite. A "Show password" checkbox sits under the password (and under the two new-password fields on account setup). One main button. "Forgot your password?" is a gold link that opens the reset form in place (native `details`). The client profile form has no county question, matching the booking forms.
- **Partnership request form, home-visit hint:** picking "Caregiver request" (Senior/homebound) or "Sensory-safe home visit" (Special needs/sensory) shows a gold status note under "Which one?": "Booking a visit for one person at home? The home-visit form lets you pick the time now. Book a home visit", linking `/book` (or `/book?reason=sensory_neurodivergent`). The form still sends if they stay. The link comes from `bookHref` on the detail in `content/requests.ts`.
- **Partnership request form, slots** (`RequestForm`, for the other request types): "How should the N slots sit?" (back-to-back or at the same time) only shows, and is only required, once two or more 4-hour slots are asked for.
- **Events page** (`app/(site)/events/page.tsx`): each upcoming event with a location ends in a gold "Get directions" link (Google Maps, new tab, 44px tall). The hero's pricing note links "see event services" to the `#services` section, so the nail and massage rates are one tap away on a phone.
- **Partnership inquiry page** (`app/(site)/request/page.tsx`): the hero has two ghost buttons, "Call 267-699-7633" (tap-to-call) and "Email Mike", for partners who would rather talk first. The partnership, referral and vendor forms leave out the 24-hour cancellation fee line (`cancellation={false}` on `FormFoot`), because they book no appointment; booking and care plan forms keep it.
- **About page** (`app/(site)/about/page.tsx`): the hero has "Book a visit" and a ghost "See his work" (→ /gallery), like the other page heroes. the License fact card adds a gold "Verify with the state" link (new tab) to the PA Department of State license lookup page, shown only when a real license number is set.
- **Who we serve qualifying reasons** (`app/(site)/services/page.tsx`): each of the five reasons is a 44px row with a gold → that opens `/book?reason=<id>`, and the booking form picks that reason for you (`QueryPrefill` in `components/forms.tsx`, which ignores unknown values). The lede reads "Tap the one that fits to start the intake with it filled in." "What it costs" ends the care plan sentence with the cheapest published plan, read from the catalog ("from $150 a month with unused cuts carried over"), and the FAQ answer on booking for someone else ends with a "Start the intake" link to /book.
- **Who we serve groups** (`servedGroups` in `content/compliance.ts`, on Home and Who we serve): all four rows link. Homebound seniors and Neurodivergent go to their pages; Post-op and Hospice, which have no page, open the intake with the matching reason picked (`/book?reason=post_surgical`, `/book?reason=facility_confinement`).
- **Care plans page links:** the row under the plans ("Care plan terms", "Cancel or update a card", "See visits left in your account" → /account), spaced with a gap instead of dots so a wrapped line never ends on a stray "·", and the closing "Request a care plan" link on the terms page are 44px tall tap targets. The same goes for "Verify with the state" on About, "Back to booking" on Privacy and the three "Not the right form?" links beside the booking form. Links inside sentences stay inline.
- **Events page** (`app/(site)/events/page.tsx`): When there are upcoming dates, "Dates on the calendar." sits right under the hero, before the kinds of event days and services, so the next date is the first thing seen. With none, the "New dates posted soon." note (with the Instagram link) stays lower, just above Past events, so an empty note does not push the useful content down. Upcoming and past cards both show the date and, when set, " · location".
- **Home "Next community event":** when Content → Events has an upcoming event, the home page Partnerships section ends with one card-style link to /events: a sun eyebrow "Next community event", then "Title · date · location →" (first upcoming event, in the Events order). With none, nothing shows. The Community Care Cuts link in the barber section opens in a new tab, like on About.
- **Event request form** (`RequestForm`, for Community or private event and Corporate/brand): an "Event services" box with Barber / Nails / Barber and nails pills, a "Full spa day" chair-massage checkbox (and massage table), barber cards with skill chips, start and end time, and a crowd-mix pill row when nails are picked. A gold-outlined estimate box shows the nail-tech count and the nails and massage prices, and says barber time is quoted. Prices, barbers and crowd guesses live in `content/event-services.ts`; the math is in `lib/event-pricing.ts`.
- **Form errors:** on a failed submit, the box at the top lists every problem as a link to its field, in page order, and the page jumps to the first one. Editing a field clears its error. When neither a phone nor an email is given, both fields get the same message ("Add a phone number or an email so Mike can confirm the visit.") and the box lists it once. A wrapped item keeps its bullet on the first line. Error wording matches the field label ("Choose a visit type." for Visit type).
- **Client account** (`app/(site)/account/`): sign-in, the one-time welcome link, the password and details form (with the same eligibility questions and certification as booking), and an account page with upcoming visits (date with "Tomorrow" or "In N days", Confirmed or Waiting on Mike to confirm, the address, and a gold "Text Mike about this visit" link that opens a text to Mike starting "Hi Mike, it's Ana. About my home visit on Tue, Dec 22 at 1:00 PM: ", and on confirmed visits an "Add to Google Calendar" link beside it that opens a one-hour event in New York time with the address, or an all-day event when no time is set; `calendarUrl`), up to five recent visits, the care plan and its billing. An active care plan adds a white line with the same month count Mike sees on Care plans ("1 of 2 visits used in December 2026, including any carried over. 1 left."), from `carryoverUsage` and `usageSentence` in `lib/schedule.ts`. A visit on the care plan adds " · Care plan visit" after its status, so the client can tell it is covered. A paused plan adds a gold "Text Mike to restart it" link (36px) that opens a text starting "Hi Mike, it's Ana. I'd like to restart my care plan (The Rotation)." With nothing upcoming but a past visit on file, the card reads "Nothing booked. Your last visit was 23 days ago." with a gold "Text Mike to book the next one" link (44px) that opens a text starting "Hi Mike, it's Ana. I'd like to book my next home visit." The intro links Mike's phone number. Visit sorting is in `lib/account-visits.ts`. Forms are in `app/(site)/account/forms.tsx`. Every link and button on the account page (Request a home visit, See the plans, Edit details or password, Sign out) and the Show password row are at least 44px tall. Your details skips a missing phone instead of showing an empty " ·  · ".
- **Inputs:** 12px radius, dark fill, and a sun border on focus. Invalid inputs get a pink border, and the error text sits under the field.
- **Selects:** a yellow chevron in place of the OS arrow, and an unanswered select is grey like a placeholder. In Chrome and Edge (`appearance: base-select`) the open list is a dark panel with a yellow-tinted hover and a yellow chosen option; Safari and Firefox keep their own dark list, and iPhones keep the OS wheel. All of it is in `globals.css`, so any new `<select>` gets it with no extra classes, in admin too.
- **Date and time fields** use the browser picker in dark mode, with its icon visible.
- **Option chips** (veteran, disability): 44px pills, a white outline that turns gold on hover, and a yellow outline with a light yellow fill when chosen. Keyboard focus shows the sun ring. On the booking and care plan forms the two questions sit under a hairline rule with the intro "Two optional questions about the person receiving the cut. Skip them if you like.", so the optional note doesn't read as part of the address above it.
- **Checkboxes and radios** use the sun accent color.

### Admin (`components/admin/`)

- **`EditDrawer` (`drawer.tsx`):** a native `<dialog>` opened with `showModal()`, slid to the right edge over a 70% black backdrop. The top layer escapes frosted panels (backdrop-filter traps fixed children), the page behind is inert so Tab stays in the drawer, Escape, Close, Cancel or a press on the backdrop closes it, and focus goes back to the button that opened it. Close is an outline pill (36px tall) beside the title, so it is easy to hit on a phone.
- **`AdminShell` (`Shell.tsx`):** the logo on top, then four groups. Schedule holds This week and Calendar. People holds Home visits, Clients, Care plans and Engage. Events holds Requests and Staff. Site holds Content, Prices and Account. The selected item has a white 10% fill and a yellow bar on its left edge.
- **Home visits quick filters:** pills above the filter form for Today, Next 7 days, Needs confirming (status new) and All. They are plain links that fill the same status/from/to query; the matching pill is solid sun with `aria-current="page"`. The filter form opens with a full-width search ("Name, phone, email or address", the same match as Clients: text anywhere, or 3+ digits of the phone) that combines with status and dates. The count line reads "2 visits matching “pending”", and no pill is marked while a search is on. Below it the cards sit in up to three groups, each a display heading with its count like Requests: "Coming up" (soonest first), "Past, not marked done" (open visits whose date has passed, with a gold "The date has passed. Open each one and mark it done or cancelled." note) and "Done and cancelled" (newest first). Empty groups are hidden. The grouping is `groupVisits` in `lib/admin/visit-groups.ts`.
- **Admin Account:** the sign-in card shows the email on its own full-width line (no "Password: Hidden" row). Passkeys and remembered devices never used read "Last used: Not yet". The New home visit drawer's ZIP brings up the number pad.
- **Calendar:** the range title uses `Intl.DateTimeFormat.formatRange`, so it reads "Dec 21 – 27, 2026" or "Dec 21, 2026 – Jan 24, 2027" across New Year. Days before today are at 50% opacity. The legend reads Home visit, Care plan, Event, Closed. Each chip has an accessible name with the client and the full date and time, because phone chips show only the start time. Tapping a day number picks that day (gold ring); on an empty day the whole box is the button. Each day button's name says the date, "today" or "closed" when they apply, and "2 booked" or "nothing booked". Picking a day spells it out in a panel under the grid: "Mon, Dec 21 · Tomorrow", each visit with its full time and name, "Nothing booked." when empty, and a "+ Visit this day" button (today and later) that opens New home visit with the date filled in. Beside it, an open day (today and later) has a ghost "Close this day" pill (36px) that opens a drawer saying what closing does, with an optional private note; it saves a one-day blackout through `saveBlock`, the same as "+ Dates". Date ranges below the grid read "Closed" or "Available" with dates like "Sat, Dec 26" (a range as "Thu, Dec 24 – Sat, Dec 26"), current and future first, past ones marked "past".
- **Care plans list:** a summary line ("N active · $X a month", then counts waiting on the first payment, paused and cancelled), then filter pills styled like the Clients ones: "All plans (N)", "Need a visit (N)" (`?show=visit`: active, visits left this month, nothing booked) and "Waiting on payment (N)" (`?show=waiting`), each filter with a one-line hint and its own empty state. Cards are sorted active, waiting, paused, cancelled, by name. Each card has the plan and price, visits used (active plans only; a plan waiting on payment says "Starts once the first payment comes in.", a paused one "On pause. Text to start it back up.", a cancelled one "Cancelled."; the plan page likewise drops "This month" unless active), "Next visit Tue, Dec 22 · 1:00 PM · In 2 days" (or amber "No visit booked yet" on an active plan with visits left, with a yellow "Add a visit" button under it that opens a drawer with the visits-left line and the same date and time form as the plan page, `MemberVisitForm` in `NewRecords.tsx`), and gold "Call <phone>" and "Text" links. Text prefills from `planText`: a plan waiting on its first payment asks "Want me to resend the payment link?"; an active plan with no visit booked says how many visits are left and asks "What day works for the next one?"; a paused plan says it is on pause and asks "Want to start it back up?"; otherwise just the greeting. The plan page links the phone, email and address (tel, mailto, Maps), shows each visit with its relative day, and spells underscored values as words, with a capital first letter ("Prefer not to say"). The event request page shows its location type the same way ("Community site").
- **Clients list:** search matches name, email, address, or 3+ digits of the phone. While searching, a line reads "N of M clients match “…”" with a Show all link. Each card ends with the visit and plan counts, then "Next <date>" (soonest open visit) and "Last <date>" (latest past visit, not cancelled).
- **This week "Needs you":** a panel under the heading that counts home visits to confirm (links to the Needs confirming filter), event requests needing a reply (links to Requests) and past visits never marked done (links to Home visits with `status=open` up to yesterday). It also counts clients due for a cut (last visit 4+ weeks ago, nothing booked; `dueForCut`), linking to Clients "Due for a cut" (`?show=due`). Only non-zero lines show; otherwise "Nothing waiting on you." The counts come from `deskTodo` in `lib/admin/todo.ts`.
- **This week "Coming up":** an "Open the calendar" link sits beside the heading (the Dispatch log card no longer repeats a Calendar button). Rows are grouped under one small uppercase header per day ("TOMORROW · SAT, DEC 26", how far off from `relativeDay`, then the date), so a day with three visits reads as one block. Each row has the name (links to the record), the time ("Time not set" when there is none) and what it is ("10:00 AM · Home visit", or the event package for a request, such as "Community pop-up"), the status chip, and gold links underneath for the address (opens Google Maps) "Call <phone>" and, on home visits, "Text to confirm" while the visit still needs confirming (new, requested, pending payment) or "Text a reminder" once it is confirmed (opens a text with the same confirmation the visit page prefills, from `visitReminder`). Those links are at least 36px tall for tapping on the road. The list shows the next 8; when more are booked, "N more coming up on the calendar" under it links to the calendar.
- **Requests page:** three sections, each with a count. "Needs a reply" holds requested and reviewing, soonest date first. "Booked" holds confirmed and scheduled, soonest first. "Past and closed" holds declined, completed, cancelled and past-date requests, newest first. The grouping is in `lib/admin/request-groups.ts`. Each card reads "Community pop-up · In 3 days" under the name. Money in admin always goes through `formatDollars` ("$1,200", never "$1200"), and paid dates read "Dec 18, 2026".
- **`PageHeading`, `StatusBadge`, `EmptyState`, `Warning`, `Notice`, `DataTable`** (`ui.tsx`).
- **`RecordCard`, `RecordGrid`, `ReadOnlyField`, `AdminField`, `Badge`** (`fields.tsx`). `RecordName` (Requests and Care plans lists) is a white display title, sun on hover, and its link covers the whole card, so the card is one tap target. Other controls in that card (the edit pencil, Call) sit above it with `relative z-10`.
- **`EditDrawer`** (`drawer.tsx`): every edit happens in a side drawer, so pages stay read-first.
- **`NewBookingDrawer`, `NewMembershipDrawer`** (`NewRecords.tsx`): the "New booking" and "New care plan" drawers on Home visits, Care plans and Clients. A new care plan never charges a card. It gives a Stripe link (shown in the form, and texted when there is a phone) that the client pays themselves.
- **`EditClientDrawer`** (`EditClient.tsx`): "Edit client" (name, phone, email). A grey pencil (36px tap target, turns sun on hover) sits beside the client's name on visit cards, the visit page, the Clients and Care plans cards; on a client profile and a care plan page the heading name itself is the button, with the pencil after it. `saveClient` writes the change to every visit, care plan and the sign-in account, and moves the profile URL when the email or phone changes.
- **`InviteClientDrawer`** (`NewRecords.tsx`): "New client" on Clients and "Send account invite" on a client profile. It emails and texts a one-time link to the client account form.
- **Content → Site copy:** cards are grouped under the public page they show on (Home page, About, Partnerships, Community events) with a "View page" link, and named in plain words ("Headline, start", "Under the headline", "Intro") instead of raw keys. A headline's start card shows the whole headline under "Reads as". **Gallery** item titles wrap to two lines instead of cutting off.
- **Request detail** (`app/admin/(panel)/requests/[id]/page.tsx`): under the heading, a sun-tinted "Next:" bar says the one thing the request needs, in the order Mike works it: "Add the 4-hour slots to hold the date.", "Set the quote with Edit.", "Make the payment link and send it.", then "Waiting on payment…" (`requestNextStep` in `lib/admin/todo.ts`). It is gone once paid, confirmed (Mike may take payment offline), declined, cancelled or completed. Once the last slot or event date has passed, an open request only shows "The date has passed. Mark it completed with Edit.", even if it was paid. The Edit drawer lists statuses as words with a capital ("Reviewing", not "reviewing"), and "+ Slot" opens on the requested event date when no slot is held yet. Each card on the Requests list shows the same step as a sun "Next: …" line under the price (first sentence only, so "Next: Waiting on payment."). Email, phone and location are gold mailto, tap-to-call and Google Maps links (at least 36px tall). The date reads "Mon, Dec 28 · In 8 days", and slots read "Wed, Dec 23 · 10:00 AM–2:00 PM".
- **Engage "New promo"** (`PromoFields.tsx`): the email subject only shows when the promo goes by email, and texts get a live "N / 300 characters" count that turns amber past the limit (the same limit `sendCampaign` enforces). A white line above Send says who it reaches ("Goes to 8 by text and 8 by email." or "Test only: goes to <cell>."). The send-to-everyone confirm names the same counts, and a test send skips it: `AdminForm` takes its confirm question from a hidden `confirm_text` field when the form has one (empty skips it). Sent dates read "Dec 18, 2026".
- **Request and care plan detail:** the Phone field shows the number (tap to call) and a gold "Text" link beside it that opens a text starting "Hi {first name}, it's Mike from Philly Fades. ", the same greeting as client and staff pages.
- **Staff cards:** the cell, a "Text" link (opens a text starting "Hi Adora, it's Mike from Philly Fades. ") and the email are gold tap-to-call, sms and mailto links, at least 36px tall.
- **Admin Content → Events:** cards sit under "Upcoming (N)" and "Past (N)" headings, each with its own empty line ("No upcoming events. The site shows its “new dates soon” line."). A published card's grey badge reads "Shown #2 on the site" (its place among published events of that kind); hidden ones show only "Hidden". The location line is skipped when the description already opens with it.
- **Admin Prices plan cards** (`app/admin/(panel)/content/plans/page.tsx`): under what a plan includes, a white line says who is on it ("1 person is on this plan." / "Nobody on this plan yet.", counting care plans that are not cancelled), and the delete confirm adds the same sentence. An active plan's grey badge reads "Shown #2 on the site" (its place among active plans) instead of the raw "Order 1"; inactive plans keep "Order N".
- **Staff "Offered, coming up":** a card whose person was offered an event still ahead (not declined, cancelled or completed) ends with a thin rule, a small grey "Offered, coming up" label, and one 36px white row per event, soonest first (the organization on its own line when there is one, then "Community pop-up · Tue, Dec 29 · In 3 days", sun on hover), linking to the request. Beside each event, a gold 36px "Text about it" link (when the person has a cell) opens a text starting "Hi Adora, it's Mike from Philly Fades. About the community pop-up on Thu, Dec 31: ".
- **Settings** (`content/settings`): a missing phone or email reads amber "Not set, so hidden on the site". The Instagram and in-shop links are gold and open in a new tab, so Mike can check them. The form brings up the phone keypad, email and URL keyboards.
- **`VisitCard`** (`VisitCard.tsx`) shows information in this order, top to bottom:
  1. service type chip and status
  2. date and time, which links to the visit, with how far off it is underneath ("Today", "Tomorrow", "In 4 days", "2 days ago", from `relativeDay` in `lib/admin/dates.ts`) and the requested time when it differs
  3. the service (plan or "Single home visit") and price, directly under the date
  4. client name, which links to the client profile, with tap-to-call, then "Text to confirm" (new, requested, pending payment) or "Text a reminder" on open visits dated today or later (the same `visitReminder` text as This week), then email (all 36px tall for tapping)
  5. address block, which opens Google Maps in a new tab
  6. qualifying reason. A missing reason shows in amber on visits still to happen, and in plain grey on cancelled or completed ones, where there is nothing left to fix.

  Cancelled and completed visits are dimmed to 75%.
- **Order on the page:** plans, events and gallery items show a muted "Order 2" chip, and their edit forms label the field "Order (lowest first)" with a number keypad on phones, instead of the database name "Sort".
- **Engage "Send to":** beside "Send by", a select picks "Everyone on the list" or "Clients due for a cut (N)" (the same rule as the Clients filter: last visit 4+ weeks ago, nothing booked; `dueForCut`). Due skips uploaded contacts and anyone who opted out (`dueAudience` in `lib/admin/data.ts`). The "Goes to" line and the confirm ("Send this to every client due for a cut? 3 by text.") follow the pick, and a send to a group with nobody reachable is refused with "Nobody in that group can get this."
- **Engage text preview:** once a text promo has a message, a box under the character count shows "Each person gets:" and the exact text (with the business name and "Reply STOP to opt out." from `promoSms`). When it runs past one SMS segment the label reads "billed as 2 texts" (`smsSegments` in `lib/contacts.ts`).
- **Engage "Sent" list:** a bordered card list, not a table, so it fits a phone without sideways scrolling. Each row shows "Dec 20, 2026 · Text" in small grey, the subject (email), two lines of the message, and "Use again"; the count sits on the right as "8 sent", with an amber "N failed" under it when any failed.
- **Engage "Use again":** each row in the Sent list has a gold "Use again" link (`?reuse=<id>#new-promo`). It refills New promo with that promo's channel, subject and message, retitles the panel "New promo, from a past one", and the preview and counts update. Nothing sends until Send and its confirm.
- **Staff coverage:** under the Staff heading, a muted line counts people taking gigs per skill ("Taking gigs: Barber 1 · Nails 1"), and an amber line names any skill nobody covers ("No one taking gigs for massage yet."), from `skillCoverage` in `lib/staff.ts`. People taking gigs are listed first.
- **Requests list cards:** under the quote line, gold "Call <first name>", "Text" and "Email" links (36px tall, above the card's whole-card link) reach the contact without opening the request. Text and Email prefill a reply from `requestText`: under Needs a reply, "Hi Dana, it's Mike from Philly Fades. I got your request for Fri, Jan 1. When's a good time to talk it through?"; under Booked, "Confirming we're set for Fri, Jan 1." Email's subject is "Your Philly Fades request". When the request has a location, it shows as a muted line (one line, truncated) above the quote, and a gold "Directions" link after Email opens it in Google Maps in a new tab.
- **Clients "Booked next":** a pill between "All clients" and "Due for a cut" (`?show=booked`) lists clients with an open visit from today on, soonest first, under "Clients with a visit coming up, soonest first." Every card's footer gives the next visit with a relative day: "Next Tue, Dec 29 (tomorrow)", "(in 3 days)".
- **Clients "Due for a cut":** under the search, pills read "All clients (N)" and "Due for a cut (N)" (`?show=due`), styled like the Home visits quick filters. Due means a past visit 4 or more weeks ago and nothing booked (`dueForCut` in `lib/admin/clients.ts`). Due cards add a gold "Text a check-in" link that opens a text starting "Hi Ana, it's Mike from Philly Fades. It's been a few weeks since your last cut." (`checkInText` in `lib/admin/reminder.ts`); every other card with a phone has a plain "Text" link that opens with the greeting. The name, phone, Text, email and address (Google Maps) links on each card are 36px tall. Content → Settings shows the Instagram and in-shop links at the same height. With this, every admin page except the Calendar month grid (whose day cells are the tap targets) has no link or button under 36px.
- **Downloads:** Home visits has "Download dispatch log" and Clients has "Download clients" (name, phone, email, address, visits, care plans, next and last visit), both as ghost buttons beside the page's yellow actions. Both CSVs go through `lib/admin/csv.ts`, which quotes every cell and puts a ' before a leading = + - @ so spreadsheets don't run it as a formula.
- **Visit detail** (`app/admin/(panel)/bookings/[id]/page.tsx`): a header panel tinted with the booking color that leads with the date and time and how far off it is, then the service and price, then the client. Below it is an action row. The one next status step is a yellow pill (Confirm visit, Mark scheduled, Mark completed; `nextStep` in `lib/admin/todo.ts`). From the visit day on, a confirmed visit skips straight to Mark completed. A completed visit puts a yellow "Book the next visit" pill in that spot: it opens New home visit with the client, address, qualifying reason and address type filled in and the date set four weeks after this visit (or tomorrow if that date has passed). Call, Text, Email, Directions and Client profile are ghost pills. On a visit that is not cancelled or completed, Text and Email open with a confirmation already written ("Hi Ana, it's Mike from Philly Fades. Confirming your home visit on Mon, Dec 21 at 10:00 AM, at <address>. Reply here if anything changes."), with the email subject "Your home visit, <date>" (`lib/admin/reminder.ts`). Cancel visit is a red outline pill on the right that asks for confirmation. Under the header are Client, Where and Payment panels (the Payment panel shows the card on file and payment status, a Charge card button with the visit total, or a card link to text the client when no card is saved), then the dispatch log, grouped as Eligibility, Dispatch and Notes. Missing compliance fields show in amber.
- **Detail page back links:** the visit, client, request and care plan pages open with "← All home visits" / "← All clients" / "← All requests" / "← All care plans", 14px and 36px tall. On the visit page the client's phone and email are 36px rows, and a referrer's contact ("Booked by …", also on the client profile) is a gold call or mail link when it is a phone number or an email (`contactHref` in `lib/admin/clients.ts`), and plain text otherwise.
- **Delete:** the visit page and the client page end with a red outline "Delete visit" / "Delete client" button under a short note, after a hairline rule. It asks to confirm first. Delete is for test, duplicate or spam records; real visits are cancelled. Records with a charged visit or live Stripe billing cannot be deleted (`deleteBlocker` in `lib/admin/clients.ts`). Staff, plans, events and gallery photos keep Delete (or Remove) at the foot of their Edit drawer, after a hairline rule, so list cards show only Edit and titles get the room on phones.
- **Client profile** (`app/admin/(panel)/clients/[key]/page.tsx`): stat tiles, then Contact, Eligibility and Care plan panels, then a Billing panel (care plan subscription status from Stripe, card on file, what has been charged and what still needs a card or a charge; `components/admin/Billing.tsx`), then upcoming visits, history and notes. Under the header, contact pills read Call <phone>, Text <first name> (opens a text starting "Hi Ana, it's Mike from Philly Fades. "), Email and Map. The header has a yellow "Book a visit" button beside the account invite: it opens New home visit with the name, phone, email, last address, qualifying reason and address type already filled in. Visit cards on this page leave out the client name and contacts (`VisitCard hideClient`), because the header already shows them. In the Care plan panel, the plan name is a 36px link to the plan page, and an active plan shows its visits used ("1 of 2 visits used in December 2026, including any carried over. 1 left."); with visits left it adds a yellow "Add a plan visit" button that opens the same drawer as Care plans (`MemberVisitForm`), so a member visit counts against the plan instead of going in as a paid visit.

**Component states**

- Hover: links underline (gold links inside a sentence are always underlined, set in `globals.css`, because gold and body text are too close in brightness. The rule covers links directly inside `p`, `li`, `dd`, `span` and any wrapper with the `inline-links` class, which `PageHero`, `SectionHeader` intros and the Book page side panels use), cards get a gold border on the public site, and admin rows get a white 5% fill.
- Focus: a 2px sun outline offset by 3px everywhere.
- Disabled: 50% opacity with a not-allowed cursor, plus a sentence saying what unlocks it.
- Empty: an `EmptyState` sentence that says what will appear here. Never leave a blank area.

## 6. Voice and wording

The site's wording is part of its compliance. Wording strings live in `content/` (`site.ts`, `compliance.ts`, `pricing.ts`, `programs.ts`, `events.ts`, `requests.ts`) and in the `site_copy` table that the admin Content page edits.

- Say **"home visit"**, never "house call". The internal column names (`house_call_fee_cents`) stay as they are and are never shown to anyone.
- Say **"care plan"** for recurring memberships, in the nav, headings and body text. URLs (`/memberships`) and code names stay as they are. Care plans are for eligible clients only.
- Frame the service as a **licensed mobile and homebound dispatch service** for people who cannot get to a shop, such as people with a chronic illness, a physical disability, recovery after surgery, sensory or neurodivergent needs, or confinement to a facility.
- **Never quote or cite actual laws.** Refer only to "Pennsylvania State Board of Barber Examiners requirements". The statements are in `complianceStatement()` and `eligibilityStatement` in `content/compliance.ts`.
- The barber license number is `licenses.barber` in `content/compliance.ts` (currently BM095187).
- School, National Guard and Adopt-a-Box work sits under **"Community & Institutional Partnerships"**.
- The sanitation note (`sanitationNote`) goes in every confirmation email and text.
- **Prices:** "Home visits start at $100". Distance and time of day can add to the total, which is confirmed before the visit. Cancelling inside 24 hours costs half the booking. A no-show is charged the full price. Unused care plan cuts carry over.
- **Tone:** plain, warm and specific. Short sentences, full words, no hype, no emoji and no exclamation marks. Write as Mike talking to a family member or caregiver.
- **Contact:** contact@phillyfadesbuzzboxx.com, 267-699-7633 (`content/site.ts`).

## 7. Where things live

| What | File |
| --- | --- |
| Color and font tokens, frosted classes, input styles, admin overrides | `app/globals.css` |
| Font loading | `app/layout.tsx` |
| Public components | `components/ui.tsx`, `components/forms.tsx`, `components/Header.tsx`, `components/Footer.tsx` |
| Admin status mapping | `components/admin/design.ts`, chip colors in `components/admin/ui.tsx` |
| Admin components | `components/admin/*.tsx` |
| Service-type colors, client keys, Maps links | `lib/admin/clients.ts` |
| Business details (name, phone, email, starting price) | `content/site.ts` |
| Compliance wording, qualifying reasons, address types, license | `content/compliance.ts` |
| Photos and logo | `public/images/` |
| Event invoice email: amount due and due date only (inline-styled HTML: `ink` page, `#161618` card, `sun` Pay button; logo is `logo-email.png` because email clients drop webp) | `lib/invoice-email.ts` |

## 8. Changing the theme safely

1. Change a token in one place: `@theme` in `globals.css`. Admin and the public site share it.
2. Check text contrast. Body text needs at least 4.5:1 against its panel, and the frosted fills are tuned so that it passes.
3. Run `npx tsc --noEmit -p .`, `npx eslint app components lib content` and `npm run build`.
4. Look at the home page, booking form, the admin Home visits page and a client profile, on both desktop and phone widths.
5. Update this file.
