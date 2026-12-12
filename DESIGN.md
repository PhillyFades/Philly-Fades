# Philly Fades Buzz Boxx design guide

This is the design system for the public site and the admin desk. The redesign was made directly in code, so the code is the source of truth. This file says what the rules are and where each one lives. Update it when you change a token or add a component.

There are two surfaces with one shared identity:

- **The public site** is dark, black and gold, with frosted glass panels over a dimmed photo of Mike's work.
- **The admin desk** is a light, warm work surface with white frosted panels over a faded version of the same photo.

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

**Logo.** The logo is `/images/logo.webp` (transparent background), set as `logo` in `content/site.ts` and drawn by `Logo` in `components/Logo.tsx`. The favicon is `app/icon.png` and `app/apple-icon.png`, and link previews use `/images/og-logo.jpg` (`ogImage`). Regenerate all three from the same source file when the logo changes.

### Admin desk (light)

Tokens are in `components/admin/design.ts` (`desk`) and are applied by the `.admin-ui` overrides in `app/globals.css`.

| Token | Value | Used for |
| --- | --- | --- |
| canvas | `#f4f1ea` | Page background |
| surface | `#ffffff` | Cards and panels |
| ink | `#1c1915` | Text, dark buttons, selected nav item |
| muted | `#6b645c` | Labels and secondary text |
| line | `#e4dfd6` | Borders and dividers |
| accent | `#8a5a12` | Links, phone and email, the "sun" and "gold" text in admin |

**Status colors.** Each color has one job. Don't add a new color for a single page. The status mapping is in `statusTone()` in `components/admin/design.ts`.

| Tone | Background / text | Statuses |
| --- | --- | --- |
| attention | `#fff6e0` / `#6b4e10` | new, requested, pending payment |
| good | `#e5f4e8` / `#1d6b3a` | confirmed, scheduled, active, published |
| quiet | `#f1efe9` / `#3d3a34` | completed, paid |
| muted | outline only | anything else (cancelled, dispatched, paused) |

**Service type colors.** Home visit cards are colored by the kind of visit. These are set in `serviceStyle` in `lib/admin/clients.ts` and shown in a legend above the grid.

| Type | Bar | Chip | Meaning |
| --- | --- | --- | --- |
| Home visit | `#c5922a` gold | `#fbf1dc` / `#7a5310` | Single paid home visit |
| Care plan visit | `#6d5bd0` violet | `#eeebfb` / `#45389a` | A visit on a client's recurring care plan |
| Caregiver or agency | `#2f8a7a` teal | `#e2f3ef` / `#1d5f53` | Booked on someone's behalf, invoiced or by voucher |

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
- **Buttons:** minimum height 48px (`min-h-12`) on the public site and 36px in admin. Both are comfortable touch targets. Admin primary buttons (drawer triggers, form submits) are ink-filled with white text; brand yellow stays on the public site.
- **Vertical rhythm:** every public section is `Section` (`py-16 md:py-28`). `Section ruled` adds a hairline on top to separate it from the one before. Page heroes are `pt-32 md:pt-44`. The footer link lists sit side by side on phones.
- **Phone layouts in admin:** the This week stat tiles stay three across. The month calendar shows only start times ("10AM") in each day on phones, with the full slot and name from `sm` up.

## 4. Frosted panel recipe

Frosted glass only works if something real sits behind it. Both surfaces use a fixed photo, dimmed by a gradient, so text never sits on the bare photo.

| Class | Where | Recipe |
| --- | --- | --- |
| `.site-backdrop` | Public, behind everything | `mike-work-02.webp`, covered by an ink gradient from 86% to 98% |
| `.panel` | Public feature panels | `rgb(30 30 32 / .55)`, `blur(20px) saturate(140%)`, inset top highlight, soft drop shadow |
| `.bg-card` | Public cards | Same blur as `.panel`, with only the inset highlight |
| `.form-surface` | Public intake and request forms | `rgb(22 22 24 / .94)`, almost solid so the backdrop photo never shows behind the fields. Muted text inside it is lifted to `#c9c6bf`. Inputs use a `white/7` fill with a `white/28` border |
| `.glass` | Header, ghost buttons | `rgb(14 14 15 / .62)`, `blur(22px) saturate(150%)` |
| `.admin-canvas` | Admin, behind everything | The same photo, covered by a canvas gradient from 82% to 92% so the photo shows through the glass |
| `.admin-frost` | Admin sidebar and top bar | `rgb(255 255 255 / .42)`, `blur(24px) saturate(190%)` |
| admin panels | `section.rounded-xl`, `.rounded-xl.bg-white`, `.rounded-2xl.bg-white` | 24px radius, a white sheen from 62% top-left to 30% mid, `blur(24px) saturate(190%)`, white top and left inset highlights, soft warm shadow |
| `.frost-tint` + `.tint-single` / `.tint-care_plan` / `.tint-referral` | Admin visit cards | Same glass as admin panels, tinted with the booking type at 70%: gold `rgb(244 215 152)`, violet `rgb(214 204 247)`, teal `rgb(190 229 218)`, with a matching border at 50 to 55%. Secondary text on cards is `#4a443d` and links `#6b3f05` so they pass 4.5:1 on every tint |

The rules:

- Keep the blur between 16 and 24px. Admin panels use 24px and a 24px radius.
- Visit card tints are clearly colored but light enough that ink text (`#1c1915`) and the darker card text colors stay above 4.5:1. Don't darken them further.
- Don't stack more than two frosted layers.
- Use glass sparingly in admin. Lists, filters, visit cards and actionable blocks get a panel. Read-only facts sit on the canvas. A client's page leads with contact as one row of tap-to-act pills (Call, Email, Map), then the stats in one ruled row, then eligibility as a wrapping grid beside the care plan.
- Use a 1px hairline border (`border-white/10` dark, `#e4dfd6` light) rather than heavy shadows.
- Never use gradient text, glow effects, neon, emoji icons or decorative blobs. These were removed on purpose because they made the site look machine-made.

## 5. Components

### Public (`components/ui.tsx`, `components/forms.tsx`)

Every public page is built from these parts. Don't hand-build a hero, heading block, list or closing block on a page.

- **`Button`:** `solid` (sun fill, ink text; the one main action), `ghost` (glass, white border that turns gold on hover; the second action) or `link` (sun text with an arrow; a quiet third action). `tel:` and `mailto:` links render as plain anchors. Focus shows a 2px sun ring.
- **Booking label:** the booking action is always **"Book a visit"**, in the header, heroes and the closing band. The form's own submit stays "Confirm Appointment".
- **`PageHero`:** eyebrow, `type-h1` title, lead paragraph, `actions` and optional `media` (the van or a photo) on the right from `lg` up. `display` gives the home-page size.
- **`Section` / `SectionHeader`:** the section wrapper and its eyebrow, `type-h2` title, intro and optional `action` on the right.
- **`RuledList`:** the one list style for "a short list of things": ruled rows with a `type-h3` title and a sentence. `numbered` adds 01, 02; an `href` makes the row a link with an arrow.
- **`Steps`:** numbered how-it-works panels, three or four across.
- **`Faq`:** native `details`/`summary` rows with a gold plus. No script.
- **`CtaBand`:** the closing panel at the end of every public page. The default offers "Book a visit" and the phone number; `partnership` offers "Partnership inquiry" and email.
- **`Card`:** frosted `bg-card`, hairline border, and a gold border on hover (`.lift`). Motion is turned off for reduced-motion users.
- **`Photo`:** a rounded, hairline-bordered photo frame. **`Prose`:** long text pages (terms, privacy, confirmations).
- **`Eyebrow`, `Actions`, `Container`, `Wordmark`:** small helpers. `Wordmark` is only used in the admin sidebar.
- **`ProgramView`** (`components/ProgramView.tsx`): the one template for the individual service pages (Homebound seniors, Sensory-safe) and the partnership program pages (Veterans, Shelters, Schools). Content is in `content/programs.ts`.
- **Header:** logo, the five nav links (Who we serve, Care plans, Partnerships, Gallery, About) and "Book a visit". On phones the menu adds the partnership pages, "Book a visit" and the phone number with 44 to 48px rows, and closes itself after a link is followed.
- **Footer:** contact and the dispatch shop, a Home visits column (`serviceLinks`) and a Partnerships column (`communityLinks`), then the license disclaimer, the in-shop chair link and the copyright line.
- **The van:** use `van` from `content/site.ts`, the van cut out on a transparent background (`/images/van-cutout.webp`), at its natural size with `h-auto w-full`. Never crop it into a frame. `vanPhoto` (the full photo with the skyline) is only for link previews and structured data.
- **`ComplianceNotice`:** the State Board statement and the homebound eligibility note. The wording comes from `content/compliance.ts`. It goes at the very bottom of Who we serve, Care plans and Book, never at the top.
- **Booking and care plan forms:**
  - Step 1 is the eligibility intake: qualifying reason, address type and attestation.
  - Step 2 stays disabled until Step 1 is complete.
  - The "Confirm Appointment" button is locked until the attestation box is checked.
  - The attestation box uses `.attest` (a sun-tinted outline).
  - No county question. The street address is enough.
  - The street address field suggests addresses as you type (`components/AddressFields.tsx`). Picking one fills city, state and ZIP. The list sits in the page flow under the field, never floating over other fields.
- **Form errors:** on a failed submit, the box at the top lists every problem as a link to its field, in page order, and the page jumps to the first one. Editing a field clears its error.
- **Client account** (`app/(site)/account/`): sign-in, the one-time welcome link, the password and details form (with the same eligibility questions and certification as booking), and an account page with upcoming visits, the care plan and its billing. Forms are in `app/(site)/account/forms.tsx`.
- **Inputs:** 12px radius, dark fill, and a sun border on focus. Invalid inputs get a pink border, and the error text sits under the field.
- **Selects:** a yellow chevron in place of the OS arrow, and an unanswered select is grey like a placeholder. In Chrome and Edge (`appearance: base-select`) the open list is a dark panel with a yellow-tinted hover and a yellow chosen option; Safari and Firefox keep their own dark list, and iPhones keep the OS wheel. All of it is in `globals.css`, so any new `<select>` gets it with no extra classes. Admin selects are left native.
- **Date and time fields** use the browser picker in dark mode, with its icon visible.
- **Option chips** (veteran, disability): 44px pills, a white outline that turns gold on hover, and a yellow outline with a light yellow fill when chosen. Keyboard focus shows the sun ring.
- **Checkboxes and radios** use the sun accent color.

### Admin (`components/admin/`)

- **`AdminShell` (`Shell.tsx`):** the sidebar has three groups. Schedule holds This week and Calendar. People holds Home visits, Clients, Care plans and Requests. Site holds Content, Prices and Account. The selected item is ink-filled.
- **`PageHeading`, `StatusBadge`, `EmptyState`, `Warning`, `Notice`, `DataTable`** (`ui.tsx`).
- **`RecordCard`, `RecordGrid`, `ReadOnlyField`, `AdminField`, `Badge`** (`fields.tsx`).
- **`EditDrawer`** (`drawer.tsx`): every edit happens in a side drawer, so pages stay read-first.
- **`NewBookingDrawer`, `NewMembershipDrawer`** (`NewRecords.tsx`): the "New booking" and "New care plan" drawers on Home visits, Care plans and Clients. A new care plan never charges a card. It gives a Stripe link (shown in the form, and texted when there is a phone) that the client pays themselves.
- **`InviteClientDrawer`** (`NewRecords.tsx`): "New client" on Clients and "Send account invite" on a client profile. It emails and texts a one-time link to the client account form.
- **`VisitCard`** (`VisitCard.tsx`) shows information in this order, top to bottom:
  1. service type chip and status
  2. date and time, which links to the visit
  3. the service (plan or "Single home visit") and price, directly under the date
  4. client name, which links to the client profile, with tap-to-call and email
  5. address block, which opens Google Maps in a new tab
  6. qualifying reason. A missing reason shows in amber.

  Cancelled and completed visits are dimmed to 75%.
- **Visit detail** (`app/admin/(panel)/bookings/[id]/page.tsx`): a header panel tinted with the booking color that leads with the date and time, then the service and price, then the client. Below it is an action row. The one next status step is a dark pill (Confirm visit, Mark scheduled, Mark completed). Call, Text, Email, Directions and Client profile are light pills. Cancel visit is a red outline pill on the right that asks for confirmation. Under the header are Client, Where and Payment panels (the Payment panel shows the card on file and payment status, a Charge card button with the visit total, or a card link to text the client when no card is saved), then the dispatch log, grouped as Eligibility, Dispatch and Notes. Missing compliance fields show in amber.
- **Client profile** (`app/admin/(panel)/clients/[key]/page.tsx`): stat tiles, then Contact, Eligibility and Care plan panels, then a Billing panel (care plan subscription status from Stripe, card on file, what has been charged and what still needs a card or a charge; `components/admin/Billing.tsx`), then upcoming visits, history and notes.

**Component states**

- Hover: links underline, cards get a gold border on the public site, and admin rows turn `#faf8f4`.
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
| Admin tokens and status colors | `components/admin/design.ts` |
| Admin components | `components/admin/*.tsx` |
| Service-type colors, client keys, Maps links | `lib/admin/clients.ts` |
| Business details (name, phone, email, starting price) | `content/site.ts` |
| Compliance wording, qualifying reasons, address types, license | `content/compliance.ts` |
| Photos and logo | `public/images/` |

## 8. Changing the theme safely

1. Change a token in one place: `@theme` in `globals.css` for the public site, or `desk` in `design.ts` plus the `.admin-ui` overrides for admin.
2. Check text contrast. Body text needs at least 4.5:1 against its panel, and the frosted fills are tuned so that it passes.
3. Run `npx tsc --noEmit -p .`, `npx eslint app components lib content` and `npm run build`.
4. Look at the home page, booking form, the admin Home visits page and a client profile, on both desktop and phone widths.
5. Update this file.
