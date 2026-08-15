# Easeful — Product Improvements

Prioritized, concrete improvements to the existing app. Takes priority over `IDEAS.md`.
Companion document: `../finance-web/IMPROVEMENTS.md` (content, SEO, positioning).

**Last updated:** 2026-07-29

---

## The Thesis

Easeful is being repositioned from a general financial-clarity tool to a tool for
**freelancers, contractors, and the self-employed.**

Not a rewrite. Not a change of philosophy. A change of *who it is for* — which makes
the recurring value real instead of engineered.

### Why

1. **The data model is already built for this.** `Snapshot.primaryIncome` is a
   `Range { min, max }`, and `calculations.ts` computes runway three times
   (optimistic / realistic / pessimistic). For a salaried user the range collapses
   and two-thirds of the engine does nothing. Income uncertainty is the whole point
   for freelancers.

2. **The need is chronic, not episodic.** A salaried user asks "can I afford to quit?"
   once, gets an answer, and leaves. A freelancer asks "how long until I need the next
   client?" continuously, and the answer genuinely changes week to week. Recurring
   question → recurring value → recurring payment.

3. **The marketing is already written.** `finance-web/src/content/blog/going-freelance-financial-checklist.md`
   already describes late invoices, quarterly tax shocks, and the employee-salary-to-
   invoice-revenue gap. Those are features this app does not have yet.

4. **There is nothing to lose.** GSC baseline (2026-07-29, 3 months): 9 clicks,
   1.7k impressions, 0.5% CTR, avg position 18.5. This is the cheapest moment there
   will ever be to change direction.

### Decision: one product, no salaried fallback

**Settled 2026-07-29.** There is no salaried mode and no dual-layer experience.

Maintaining two input models, two scenario sets, and two sets of copy would cost 2x on
every feature in order to serve the half that doesn't convert.

It is also unnecessary, because **the freelancer model is a superset**. A salary is one
client: confirmed, recurring, indefinite. Once income supports recurrence and
confidence, salaried users are absorbed for free.

This also handles the actual acquisition funnel correctly. Someone arriving from
"can I afford to quit my job" is salaried *now* and considering freelance. In a
freelancer-shaped app they enter savings, an empty pipeline, and see:

> **You're covered through March 14** — on savings alone. No work booked yet.

Then they book a client and the date moves. Correct answer, no fork.

**Accepted cost:** a purely salaried browser with no freelance intent bounces harder.
That cohort currently converts at approximately zero, so the trade is cheap.

### What does NOT change

Design system, i18n architecture, auth, snapshot + delta machinery, zone model,
navigation/header patterns, PDF pipeline, billing integration. This is one new table,
one calculation module, a scenario template swap, and a copy rewrite.

---

## ⚠ The gap this plan does not close

**Everything below is a building plan. With zero users, the binding constraint is not
what gets built — it is that nothing here produces users on a timescale that matters.**

The only acquisition channel in either document is SEO, and at average position 18.5
that is a 6–12 month bet at best. Phases 1–6 could all ship perfectly and still result
in zero customers.

Two things should happen *before* Phase 2, because Phase 2 is weeks of work resting on
an unvalidated thesis.

### A. Talk to 10–15 freelancers

Friends trying the app are not signal. They won't churn, won't pay, and won't be honest.

Ask, without pitching:
- Do you know roughly how long you could go without new work?
- Do you track what you have booked, and where?
- What happened the last time a client paid late?
- What do you currently pay for, tool-wise?

The thesis dies or survives on these conversations, and they cost days rather than
weeks. If freelancers don't recognise the problem in their own words, Phase 2 is the
most expensive way to find that out.

### B. Use the calculator as the wedge

`finance-web` already ships a free public runway calculator at
`/[locale]/tools/runway-calculator` — no sign-up, runs client-side. That is a
shareable artifact, and it is the strongest distribution asset in either repo.

Post the *tool*, not the app. Zero friction, nothing to sign up for, and it works as a
conversation opener in the places freelancers actually gather: r/freelance,
r/selbststaendig, IndieHackers, German *Freiberufler* communities and VGSD, freelancer
Discord and Slack groups.

**German is worth disproportionate attention** — it is already the best-converting
locale, and *Freiberufler* is a large, well-defined category with an established
tool-buying culture. Note the tension with Phase 5: the app is English-only for that
audience until localisation lands. If German distribution starts working, the Phase 5
trigger has fired.

### Sequencing implication

Phase 1 was framed as "cheap positioning test that validates before building." That
logic needs traffic to work, and there isn't any — a positioning change against 9
clicks a quarter produces no measurable signal.

So do not treat Phase 1 as a validation gate. **The validation gate is section A
above.** Phases 1 and 2 should ship together as one coherent v2 once the conversations
support it.

---

## Phase 0 — Groundwork

*No dependency on the pivot. Do these regardless.*

### 0.1 Locale plumbing only — NOT the translations

German and Spanish are the website's best-converting locales and the app doesn't speak
either (see Phase 5). But **do not write `de.ts` / `es.ts` yet.**

The i18n system enforces key parity at compile time. That means every copy change costs
*N* locales, where *N* is however many are supported. Phases 1–4 churn a large share of
user-facing strings — positioning rewrite, income + tax sections, 8 new scenario names,
Pro-layer copy. Adding two locales before that churn means paying 2x on every edit and
discarding much of the result.

**Keep N=2 while the copy is moving. Go to N=4 once it settles.**

What *is* safe to do now, because none of it churns:

- Extend `SupportedLocale` in `src/i18n/index.ts` to `'en' | 'hr' | 'de' | 'es'`
- Extend the `getTranslations()` switch, falling back to `en` for de/es
- Verify browser-locale inference in `AuthContext.ensureProfile` handles de/es
- Confirm `profiles.language` accepts the new values

Then dropping in the locale files later is a two-file change with no plumbing work.

### 0.2 Stop persisting `results`

`Scenario.results` (`CalculationResults` incl. the full `exportModel`) is roughly 90%
of scenario row weight — ~2 KB vs ~200 B for `adjustments` alone.

`calculateScenarioResults(snapshot, scenario)` in `src/utils/calculations.ts` is a pure
function of two things you already have in memory. The persisted copy is a cache, and
`src/types/index.ts:56` already documents recomputation as the fallback path.

Dropping it cuts scenario storage ~10x and deletes the `calc_version` / self-heal
machinery.

**Previously flagged as needing a snapshot-immutability check** — moot with zero users.
There is no historical data whose recomputation could differ from what was stored.
Drop the column.

**Files:** `src/types/index.ts`, `src/utils/calculations.ts`, `src/utils/resultBuilder.ts`,
`src/services/scenariosService.ts`, plus a migration dropping the column.

### 0.3 Correct storage assumptions

For the record, so this doesn't drive product decisions again:

| Row | Size | Free-tier capacity (500 MB) |
|---|---|---|
| Snapshot | ~400 B | — |
| Scenario (with `results`) | ~2 KB | ~3,000 heavy users/yr |
| Scenario (after 0.2) | ~200 B | ~15,000+ heavy users/yr |

Row storage is not the binding constraint. In order, the real ceilings are:
1. **1 GB file storage** — support attachments (1–5 MB images). Cap these hard.
2. **5 GB egress/month** — driven by page loads, not rows.
3. Database storage, distantly.

If scenario rows ever threaten 500 MB, there are thousands of engaged users and the
answer is revenue, not row caps.

### 0.4 Fix stale docs

`CLAUDE.md` in this repo claims Stripe/payments are excluded (line ~86), but
`src/utils/billing.ts` opens `tryeaseful.com/billing/checkout` — payments are live.
Also update the i18n section once 0.1 lands (currently claims en+hr only).

---

## Phase 1 — Positioning

*Cheap, reversible, and validates demand before any model work. Do this before Phase 2.*

### 1.1 Onboarding: rebuild around the income model

An earlier draft of this plan proposed an earning-type fork ("Freelance / Mixed /
Salaried"). **Dropped** — see the one-product decision above. The data model absorbs
salaried users without asking, and the question would have created a second product
surface to maintain.

New flow: language → currency → typical monthly costs → tax reserve % → **first income
entry**.

Getting one income entry in during onboarding is what makes the first "covered through"
date real rather than hypothetical. That first date is the product's entire promise —
it should land before the user has done any work.

**Files:** `src/pages/OnboardingPage.tsx` (add steps, extend `DotProgress`).

### 1.2 Copy pass

Rewrite user-facing strings toward the freelancer frame in `en.ts` first (source of
truth), then mirror to `hr.ts` / `de.ts` / `es.ts`. Primary targets: Welcome, Snapshot,
Scenarios, Results.

The tonal rules in `CLAUDE.md` do not change — calm, non-judgmental, no advice
language, no jargon.

### 1.3 Raise free limits

Current `src/utils/capabilities.ts` gates **quantity**: `maxSnapshots: 1`,
`maxScenariosPerSnapshot: 3`. This caps the exact behaviour that forms the habit — a
free user can never accumulate history, so they never feel the value that would make
them want Pro.

Interim change (full paywall redesign lands in Phase 4):

```ts
const FREE: Capabilities = {
  maxSnapshots: 100,              // anti-abuse, not monetization
  maxScenariosPerSnapshot: 20,
  // ...gates unchanged for now
};
```

---

## Phase 2 — The income model

*The one real architectural change.*

### 2.0 The architectural line

**Snapshot = your standing position. Income entries = your work pipeline.**

Income leaves `Snapshot` entirely. What remains is what is genuinely stable month to
month.

| Stays in `Snapshot` | Moves out |
|---|---|
| `fixedCosts`, `variableCosts` | `primaryIncome` |
| `liquidSavings`, `investments` | `sideIncome` |
| `totalDebt`, `monthlyDebtPayment` | |
| **new:** `taxReservePct` | |

Note what survives: `Range { min, max }` stays for **expenses** — variable spending
genuinely has a range — and dies for **income**, replaced by discrete entries with
confidence tiers. The three-estimate engine keeps working, better fed on both sides.

`sideIncome` disappears as a concept. It was always just another income entry.

### 2.1 `income_entries` table

A freelancer's income is not a monthly number. It is lumps arriving on dates with
varying certainty.

```ts
interface IncomeEntry {
  id: string;                 // crypto.randomUUID()
  user_id: string;
  client: string | null;
  amount: number;
  expected_date: string;      // YYYY-MM-DD
  confidence: 'confirmed' | 'likely' | 'hoped';
  status: 'expected' | 'invoiced' | 'paid';
  /** null = one-off. 'monthly' is what makes a salary expressible as one entry. */
  recurrence: 'monthly' | null;
  recurrence_until: string | null;
}
```

`recurrence` is what makes the superset claim true — a salary is a single `monthly`,
`confirmed` entry with no end date. Retainers use the same shape.

New `src/services/incomeService.ts` following the existing `scenariosService.ts`
pattern (CRUD + DTOs + localStorage cache keyed per user). RLS on `user_id`.

### 2.2 Confidence tiers map onto the existing estimate model

This is why the pivot is cheap:

| Existing `EstimateType` | Becomes |
|---|---|
| `pessimistic` | confirmed only |
| `realistic` | confirmed + likely |
| `optimistic` | everything incl. hoped |

Same three-curve output, same zones, same Compare and PDF pipelines — fed by real data
instead of a guessed min/max slider.

### 2.3 Forward simulation → "covered until" date

New `src/utils/runwayTimeline.ts`. Month-by-month: start at `liquidSavings`, add income
landing that month, subtract burn, subtract tax reserve. The month the balance crosses
zero is the answer.

The headline output changes from a month count to a date:

> **You're covered through November 12.**
> *Work booked through Sept 30. Savings carry you 6 weeks past that.*

This makes the Runway Clock (`IDEAS.md` #2) not a nice visual but the *correct*
representation — the answer genuinely is a date.

`calculateRunway()` in `src/utils/calculations.ts` stays as-is for the salaried path
and as a fallback.

### 2.4 Income logging UI

~5 events/month, not 50. Critically, **every entry is good news** — a client confirms,
an invoice clears, the date pushes forward. The reward is watching "covered through
Nov 12" animate to "covered through Jan 8."

This is why income logging can form a habit where expense tracking (`IDEAS.md` #1)
cannot. Expense tracking is a guilt tax with ~50 monthly chores; this is ~5 moments of
good news. **Do not build the Spending Tab.**

Same 3-tap discipline `IDEAS.md` prescribes: amount focused on open, last client
pre-selected, date defaults to today.

### 2.5 Tax reserve

One percentage slider, applied to income before it counts toward runway. A freelancer's
runway is wrong by 20–40% without it.

This is **not** a tax calculation (still excluded per `CLAUDE.md`) — it is a reserve
percentage. Keep it deliberately dumb. Skip it and this audience will not trust the
number.

### 2.6 Navigation change

Income logging needs a home, and the whole retention thesis rests on it being
frictionless. Two options:

| Option | Trade-off |
|---|---|
| **Add an Income tab** (recommended) | 4 tabs. Clearest, most discoverable. |
| Fold into Snapshot, rename tab "Now" | Fewer tabs, but buries the habit action |

Recommend the tab. A tab is the cheapest possible entry point for the one action the
product needs users to repeat.

**Files:** `src/components/layout/BottomNav.tsx`, `src/App.tsx` (new route), new
`src/pages/IncomePage.tsx` + `.css`, barrel in `src/pages/index.ts`.

### 2.7 Migration — there isn't one

**Confirmed 2026-07-29: zero real users.** Only the author and a few friends.

So: no migration, no deprecation shims, no backward-compat fields. Drop
`primaryIncome` / `sideIncome` from `Snapshot` outright and reset the tables.

This applies across the whole plan. Wherever an instinct says "keep the old field for
one release" or "make sure existing rows still resolve" — **don't.** There are no
existing rows worth protecting, and carrying compat weight through a repositioning is
how a small codebase gets slow.

Revisit the moment there is a single paying user.

---

## Phase 3 — Scenario rework

Current templates are salaried-brained. Swap them.

### Add

| `template_key` | What it models |
|---|---|
| `lose_biggest_client` | Remove the largest recurring income source |
| `client_pays_late` | Shift booked income out 30/60/90 days |
| `dry_spell` | No new work booked for N months |
| `raise_rates` | +X% on future work |
| `take_time_off` | N months no income (sabbatical / parental / burnout) |
| `add_retainer` | Recurring income added |
| `take_full_time_job` | Inverse of `quit_job` — stable income replaces variable |
| `tax_bill` | The quarterly hit |

`client_pays_late` is the one that will make freelancers feel seen — it changes nothing
about totals, only timing, and it is the single most universal freelancer cash-flow
pain. It is also already named in the freelance blog post.

### Retire

`stay_current_job` (→ rename to `current_path` as the baseline), `quit_job`,
`quit_job_side_income`, `new_job_raise`, `reduce_hours`, and `freelance` — which is now
the baseline state, not a scenario.

### Keep unchanged

`cut_expenses`, `move`, `buy_big`, `emergency_expense`, `inflation`, `roommate`,
`start_investing`, `pay_off_debt`, `custom`.

**Files:** the `type` union at `src/types/index.ts:53`, `src/utils/scenarios.ts`
(`TEMPLATE_KEY_DEFAULT_NAMES` + `resolveScenarioLabel`), the template list in
`ScenariosPage.tsx`, `applyAdjustments()` in `calculations.ts` for the new adjustment
shapes, and all four locale files.

No need to keep retired keys resolvable in `resolveScenarioLabel` — with zero users
there are no rows carrying them. Delete outright.

---

## Phase 4 — The Pro layer

### 4.1 Reverse calculator

> *"To stay Safe through year-end you need €4,200 more booked."*

For a freelancer this is not a curiosity — it is their sales target. Probably the
single most useful sentence the app can produce. (`IDEAS.md` #7, reframed.)

### 4.2 Stress test → Resilience Score

`IDEAS.md` #3, with freelancer-native shocks: lose top client, 60-day payment delay,
3-month dry spell, tax bill lands early. One memorable 0–100 number, naturally re-run
after every raise, new client, or shock.

### 4.3 Final paywall model

The line: **Free tells you where you stand. Pro tells you what to do about it.**

| | Free | Pro |
|---|---|---|
| Log income, current runway, covered-until date, zones | ✓ | ✓ |
| Snapshot history | ✓ | ✓ |
| Saved scenarios | 2 | Unlimited |
| Forward projection past current month | — | ✓ |
| Reverse calculator | — | ✓ |
| Stress test + resilience score | — | ✓ |
| Tax reserve planning | — | ✓ |
| Comparison, trends, PDF | — | ✓ |

Two properties worth noting:

- **Everything on the Pro side is computed, not stored.** Pro users cost almost nothing
  extra. Storage risk lives entirely on the free side, and that side is tiny rows.
- Free users accumulate months of real history and see the locked layer that would
  explain it. Far stronger conversion pressure than "you've hit 3 scenarios."

### 4.4 Reframe the PDF export

Freelancers need proof-of-income documents for mortgages, loans, visas, and apartment
applications. "Export your scenario" is a nice-to-have; **"income summary document"**
is a reason to pay. Same `src/utils/pdf/` code, different framing and layout emphasis.

### 4.5 Pricing

*Also recorded in `../finance-web/IMPROVEMENTS.md` — the two must stay in sync, since
the site is where the numbers are published.*

#### What caps and floors the number

**Floor —** it's a business expense. Roughly doubles tolerance versus a consumer app
and removes the "I already pay for Netflix" comparison.

**Ceiling —** it is not a system of record. No bank sync, no invoicing, no tax filing.
Bonsai charges $21–39/mo because losing it breaks a workflow. Losing Easeful doesn't
break anything; it removes clarity. Real value, but not infrastructure value.

That places it between single-purpose tools (€5–10) and freelancer platforms (€20–40).

#### The constraint that should actually drive it

**This is a low-frequency product, so annual isn't a discount play — it's churn
defence.**

Even with income logging it's ~5 sessions a month. Monthly subscriptions to
low-frequency tools die on "wait, am I still using this?" — and monthly billing asks
that question twelve times a year. Annual asks once.

Make monthly deliberately unattractive.

#### Recommended

| Plan | Price | Role |
|---|---|---|
| Monthly | **€12/mo** | Anchor. Not meant to be chosen. |
| Annual | **€99/yr** (€8.25/mo) | The real product. ~31% off. |

Frame it explicitly: *"€99/year — deductible as a business expense."* That sentence
does more work than any feature bullet.

#### Why start higher than feels comfortable

There are zero paying users today, so **price is free to test, and lowering is far
easier than raising.** A price nobody pushes back on teaches nothing.

Launch at €99/yr. If conversion is dead after 50–100 signups, drop to €69 — that is a
clean, learnable experiment. Launch at €59 and the number can never go up, and early
customers are anchored low permanently.

The German market supports this. *Freiberufler* is a large, professionalized category
with real financial complexity and an established tool-buying culture — and it is
already the best-converting locale.

#### Reverse trial

Full Pro for 14 days on signup, then narrow to free — not locked out.

Users feel the reverse calculator and stress test before losing them, then keep
accumulating history on free with the missing layer visible. For a product whose value
compounds over time this converts materially better than a pure free tier.

#### Do not

- **Seat or usage pricing.** Single user, flat rate.
- **A lifetime deal.** Tempting for early cash, but it sells perpetual access against
  ongoing Supabase costs before the retention curve is known. Revisit only if runway
  matters more than the business does.

---

## Phase 5 — Localization (`de` + `es`)

*Deliberately last. Waits for the copy to stop moving.*

Phases 1–4 rewrite positioning copy, add income/tax/timeline sections, rename 8
scenarios, and add Pro-layer strings. Translating before that means translating drafts.

| Locale | Web CTR (3mo) | App support |
|---|---|---|
| de | 1.87% | ✗ |
| es | 1.11% | ✗ |
| en | 0.22% | ✓ |
| hr | 0% | ✓ |

Croatian — the locale the app *does* support — is the worst performer at 0 clicks
across 22 impressions. German and Spanish are the best and unsupported.

**Caveat:** that gap is drawn from 9 total clicks. Directional, not conclusive. It is
consistent across *both* non-English locales, which is more than noise usually gives
you, but do not treat 1.87% as a forecast.

**Changes:** add `src/i18n/locales/de.ts` and `es.ts`, typed as `Translations`. With
Phase 0.1 plumbing already in place this is two files and nothing else. TypeScript
turns any missing key into a build error.

### Pull this forward early if either trigger fires

1. **de/es blog traffic becomes material** — say 100+ clicks/quarter from those locales.
   At that point the leak costs more than the rework does.
2. **The pivot stalls after Phase 1.** If the positioning test doesn't validate, the
   copy stops churning and localizing the current product becomes the better bet.

Until one of those happens, the leak is worth roughly six clicks a quarter. That does
not justify paying 2x on every edit in Phases 1–4.

---

## Phase 6 — Retention

- **Weekly digest email** — the retention backbone that works without an app open.
  Low effort, disproportionate churn impact. Reuse the Resend + Edge Function setup
  from `notify-support-request`.
- **PWA home-screen widget** — "Covered through Nov 12" fits a widget tile. Value felt
  daily, interaction monthly. This is the honest resolution to the daily-use question:
  the user does not open the app daily; the app shows them the number daily.
- **Memory Mode** (`IDEAS.md` #5) — one optional tap at snapshot completion. Cheap,
  genuinely differentiated, and creates a record that cannot be reconstructed elsewhere.

---

## Explicitly not doing

- **Spending Tab** (`IDEAS.md` #1) — manual expense tracking is the most-attempted,
  most-abandoned feature in personal finance. ~50 monthly chores, competing with YNAB
  and Monarch on their turf, contradicting the product's own positioning. Income
  logging (2.4) solves the same retention problem with a tenth of the friction and the
  opposite emotional valence.
- **Partner Mode** (#14), **Life Timeline** (#15) — high complexity, post-traction.
- Bank integrations, transaction import, tax calculation, VAT/invoicing. Invoicing in
  particular is a different product (Bonsai, Harvest). Stay out.

---

## Open questions

1. **Distribution** — the largest open question by far. See "The gap this plan does not
   close." Nothing in these phases produces users.
2. **Naming** — "Easeful" is calm-generic and `tryeaseful.com` has equity. Recommend
   keeping the name, changing the tagline. Revisit only if the freelancer thesis proves
   out.
3. **Phase 4.5** — €99/yr is a starting hypothesis, not a conclusion. Revisit after
   50–100 signups. With zero existing customers there is nobody to grandfather, so the
   price is completely free to move right now.

### Resolved

- *2026-07-29* — **Salaried fallback:** dropped. One product only (see Thesis).
- *2026-07-29* — **User count:** zero real users. No migration, no compat shims
  anywhere in the plan (see 2.7). Phase 0.2's immutability check is moot.

---

## Measurement baseline

Recorded 2026-07-29 so the next reading has something to compare against.

| Metric (3 months) | Value |
|---|---|
| Clicks | 9 |
| Impressions | ~1,700 |
| CTR | 0.5% |
| Avg position | 18.5 |

Note: the website was redesigned 2026-07-28 and `/tools/runway-calculator` shipped
2026-07-24. This baseline describes the *pre-redesign* site — treat the next reading
as the first real measurement.
