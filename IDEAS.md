# Easeful — Product Ideas

Validated product concepts worth building. Do not implement without explicit instruction.
Ordered by retention impact.

---

## 1. "Should I Spend This?" — Purchase Decision Tool ⭐⭐⭐⭐⭐

**Daily-by-design. Free for all users.** The trigger isn't the app — it's real life. Every time a user thinks "can I afford this?", the app is the natural place to go. Unlike every other retention feature, this one requires no habit formation and no discipline. The external trigger (a potential purchase) creates the usage moment.

Free tier rationale: this feature drives retention and daily opens for all users, making Pro feel more valuable by association. There's nothing here worth locking — it uses existing snapshot data and produces no exportable artifact. Gating it would kill the habit loop.

### What it is

A one-shot decision tool: user enters an amount (+ optional label), app immediately shows the cost in time rather than money — runway loss in days, recovery cost in days of income, and a safety signal. Three outputs, nothing more.

**Core framing:** "If I spend this, what does it actually cost me?" — not in euros, but in time, safety, and options.

### UX flow

**1. Entry point — SnapshotPage card**

A quiet persistent card near the bottom of the SnapshotPage view:

> *"Thinking about a purchase?"*
> *See what it actually costs you.*  [Check it →]

Not a floating button — too aggressive. The snapshot page is where the user already has their financial picture in mind, so the contextual placement is natural.

**2. Input — dedicated screen**

Amount field focused immediately on open. Nothing else required.

- Amount (€)
- Label (optional) — "What is it?" — for the user's mental framing only, not stored or used in logic

No categories, no dates, no extra fields.

**3. Result — dedicated full page**

Its own route (`/purchase-check` or similar), styled like the ResultsPage hero: large atmospheric elements, zone-derived color palette, big readable numbers. The content is sparse by design — lean into whitespace and large type rather than filling the screen. Same zone color logic as ResultsPage (safe = green/teal, caution = amber, stress/critical = red/rose).

Layout:

```
─────────────────────────────────────
  [Zone color atmospheric glow]

  "New headphones · €120"           ← label + amount, muted

  –18 days of runway                ← HERO, large type, zone color

  ─────────────────────────────────
  Recovery     ~6 days of income
  Safety       Still safe  ✅
  ─────────────────────────────────

  "If you skip this, you gain
   ~18 extra days of freedom."      ← bonus reframe, muted italic

  [Check another amount]  [Done]
─────────────────────────────────────
```

The hero number ("–18 days") is the visual anchor — large, colored by zone impact, impossible to miss. The two supporting stats below are smaller but clearly readable. The "skip this" reframe sits below them as a quiet but psychologically strong secondary message.

### Output logic (3 things, in order of importance)

**1. Runway impact (hero)**
> "–18 days of runway"

Expressed in days, not months. Days feel real. Months feel abstract.

**2. Recovery cost**
> "~6 days of income to recover this"

"How much of your life does this cost" — stronger than showing euros.

**3. Safety signal**
> ✅ Still safe — or — ⚠️ Approaching risk — or — ❌ Drops below your safety buffer

Derived from whether the post-purchase runway crosses zone thresholds.

**Bonus framing**
> "If you skip this, you gain ~18 extra days of freedom."

Reframes the choice as gain rather than loss. Shown below the primary stats — visible but not competing.

### Calculation (uses existing data, zero new complexity)

```
new_savings     = current_savings - expense
new_runway      = new_savings / monthly_burn
runway_loss     = current_runway - new_runway
days_lost       = runway_loss × 30
recovery_days   = expense / daily_burn
safety_signal   = compare new_runway to zone thresholds
```

Everything already exists in the app. No new data model, no new backend work.

### What NOT to build in v1

Save/history, categories, recurring tracking, "add to scenario" bridge, pattern analysis. This is a single-use decision tool. Its power is its simplicity — the moment a second list or saved state appears, it becomes something else.

### Fit assessment

✅ Free for all users — maximises retention impact
✅ Uses existing snapshot data — no new backend needed
✅ Result page styled like ResultsPage — leverages existing visual language
✅ "Time not money" output is perfectly on-brand
✅ Decision tool, not tracking — no philosophical conflict with Easeful's identity
✅ Fastest substantial feature to build on this list
⚠️ No compounding value — each use is independent, no data lock-in over time

---

## 2. Spending Tab (Pro feature) ⭐⭐⭐⭐

**The daily retention feature.** The only idea on this list that creates a daily habit loop by design rather than by nudge. Deliberately expands scope beyond Easeful's "not a budgeting app" philosophy — accepted as a trade-off because no other feature solves daily retention as directly.

### What it is

A manual daily expense tracker positioned not as budgeting, but as "build a more accurate monthly burn." Users log real spending; the app aggregates it into insights; over time, real tracked data can replace estimated snapshot inputs.

**Positioning copy:** "Track your real spending. See where your money actually goes. Build a more accurate monthly burn."

### MVP scope

**Expense entry** — amount, category, date, optional note. Nothing else in v1. No recurring, no attachments, no tags, no split, no payment methods.

**Daily list** — grouped by Today / Yesterday / Earlier this week. Each item shows category or note + amount.

**Monthly summary card:**
- Total spent this month
- Average per day
- Top category
- Projected monthly spend

The primary view is **month-based** — the user always sees one month at a time. A simple prev/next month navigator at the top lets them scroll back through history. No calendar picker needed — just arrows. Current month is the default. Future months are not navigable.

**Category breakdown** — list or simple progress bars:
`Food · Groceries · Transport · Rent · Bills · Subscriptions · Entertainment · Shopping · Health · Other`
Use this set — not fewer (too vague), not more (scope creep). No custom categories in v1.

**Rule-based insights (no AI):**
1. Top spending category — "Food is your largest category this month."
2. Subscription total — "You're spending €59/month on subscriptions." (fires if Subscriptions > 0)
3. Average daily spend — always shown
4. Projected monthly spend — always shown if ≥5 days of data
5. Spending concentration — fires if any category > 35% of total
6. Week-over-week change — fires only if both weeks have ≥3 entries (avoid misleading data)

**Spending vs. Snapshot comparison line** — a single sentence on the Spending home: *"Your snapshot estimates €1,200/month. You've tracked €1,340 so far."* No action, no redirect — just the gap, visible. Plants the seed for v2 integration and makes both features feel connected from day one.

**Pro gate** — visible locked screen for free users showing feature benefits + upgrade CTA. Option A (fully locked, no free tier) — cleaner than a partial free allowance.

### What NOT to build in v1

Bank integrations, CSV import, recurring templates, shared budgets, savings goals, custom categories, budget limits per category, charts beyond the category breakdown, complex filters, AI recommendations, behavior-based notifications, spending limits.

### Projection formula

```
projected = (month_total / days_elapsed) * total_days_in_month
```

### Data model

```ts
{
  id: string           // crypto.randomUUID()
  user_id: string
  amount: number
  category: string     // one of the 10 fixed categories
  note: string | null
  expense_date: string // YYYY-MM-DD
  created_at: string
}
```

Supabase table: `public.expenses` — same columns. Add `currency` later, not now.

### Frontend structure

```
SpendingPage
  SpendingSummaryCards      — monthly total, avg/day, projected, top category
  SpendingVsSnapshotLine    — "Your snapshot estimates X. You've tracked Y."
  SpendingInsights          — rule-based insight list
  CategoryBreakdown         — list or progress bars
  ExpenseList               — grouped by day
    ExpenseDayGroup
      ExpenseItem
  AddExpenseButton          — floating or sticky
AddExpenseModal             — fast entry sheet
ProLockScreen               — shown to free users
```

Calculate everything client-side from raw expenses — no summary endpoint needed. With <500 expenses/year per user, client aggregation is trivial and avoids a round-trip on every month change.

### Critical UX rule

**If adding an expense takes more than 3 taps, the habit never forms.** Protect this aggressively:
- Amount field focused immediately on modal open
- Last used category pre-selected
- Date defaults to today
- Submit on confirm — no extra screens

Empty state copy must not imply streaks or obligation: *"Add expenses when you remember — no need to be perfect."* Users who feel behind from missing days abandon the feature entirely.

### Rollout plan

**Phase 1 (MVP):** Add expense, daily list, monthly total, avg/day, category breakdown, 3 basic insights, spending vs. snapshot line, Pro lock screen.

**Phase 2:** Edit/delete expense, better empty states, "use tracked spending for burn" suggestion surfaced after 14+ days of data. Month navigation (prev/next arrows) should be in v1 since the view is inherently month-based.

**Phase 3:** Carry tracked burn into runway calculation (toggle or suggestion), spending trends over time, weekly compare, rolling average confidence indicator showing estimated vs. tracked burn divergence.

### Pro paywall copy

> **Track your real spending**
> Stop guessing your monthly burn. Log daily expenses, see where your money goes, and build a more realistic financial picture.
> - Log expenses in seconds
> - See monthly totals and daily averages
> - Understand your biggest spending categories
> - Compare tracked spending to your snapshot estimate

---

## 3. Runway Clock (signature visual feature) ⭐⭐⭐⭐⭐

Converts the runway number into felt time by showing *when* zone transitions will happen, not just how many months remain. Instead of "18 months," the user sees "Safe until October 2026 — Caution begins May 2027." This reframes financial runway as a personal timeline rather than an abstract number, which is the emotional core of the product.

The clock lives on the Snapshot page and reacts to every scenario — when a user runs "quit job," the clock shifts and they immediately see the new dates. An interactive slider variant lets users move income/expense dials and watch the dates change in real time.

This is a candidate for the visual identity of the app — the element that appears in every screenshot and makes the product instantly recognizable. Has strong integration potential with scenarios, stress test, and spending decisions. Also perfect for a PWA home screen widget — "Safe until Oct 2026" fits in a widget tile.

---

## 4. Financial Stress Test (Pro feature) ⭐⭐⭐⭐⭐

Runs a battery of automated shock simulations against the user's current snapshot — income drop 20%, income drop 40%, emergency €5k, emergency €10k, 3-month unemployment, 6-month unemployment, rent increase 25%. Produces a single **Financial Resilience Score** (0–100) and identifies the "most dangerous shock" — the specific scenario that causes the steepest runway collapse.

This is one of the strongest Pro subscription justifications because the behavior is naturally repeating: users run it after a raise, after a job change, after a big expense. The resilience score is a single memorable number that makes progress feel tangible. Also has acquisition potential — people share scores.

UX must be fast: run → brief animation → score → one key insight. No long report. Show "How does this compare to last time?" once history exists.

---

## 5. Decision Clarity Score (per-scenario) ⭐⭐⭐⭐

Adds a single synthesized signal to each scenario result — e.g., "Clarity: 64%" — that quantifies confidence in the decision without giving advice. Calculated from runway length, buffer size, cash flow volatility (the spread between optimistic and pessimistic inputs), and debt ratio. The wider the uncertainty range in the user's inputs, the lower the clarity score.

The score doesn't say "do it" or "don't" — it says "here is how clear the picture is." This directly reduces decision anxiety, which is Easeful's core promise. Must include a one-line explanation of what's dragging the score down ("Income uncertainty is reducing your score") so users know what to address. The formula should be explained in plain language — not a formula, just a description — to maintain trust.

---

## 6. Memory Mode — Emotional Journal ⭐⭐⭐⭐

A one-tap emotional check-in embedded at the end of the snapshot wizard (not a separate screen). User selects how they feel about their finances today: calm / unsure / stressed. This is stored alongside the financial snapshot.

Over time, the user builds a combined emotional + financial timeline: months where runway improved but they still felt stressed, or months where the numbers dipped but confidence held. No competitor tracks this. The timeline becomes more valuable the longer it exists, creating strong lock-in — leaving the app means losing a personal record that can't be reconstructed elsewhere.

On the delta screen after a snapshot update, briefly surface the emotional context from the previous snapshot: "Last time you said you felt stressed. How do you feel now?" That's a powerful moment.

**Implementation constraint:** must be zero-friction. One optional tap at snapshot completion. If it requires separate navigation it will never become a habit.

---

## 7. Annual Year in Review ⭐⭐⭐⭐

Every January, automatically surface a personal summary: how runway changed month by month, which zones the user passed through, which scenarios they explored, how their emotional state trended (if Memory Mode exists). A visual, personal artifact — their financial year told as a story.

Nobody else does this for financial wellness. The longer a user has been in the app, the more powerful this gets. A user who has 3 years of reviews will never leave. Natural re-engagement moment — push notification + email, sent once a year, near-guaranteed open. Start collecting the data now so this feature is ready to surface in 12 months.

---

## 8. "What Would It Take?" — Reverse Calculator ⭐⭐⭐⭐

Instead of "if I quit, what happens?" — flip the question. User sets a target ("I want 12 months runway") and the app calculates the minimum change required: how much income needs to increase, how much expenses need to drop, or how much savings needs to grow. Each lever shown independently.

Directly answers the question users are actually trying to answer: "what do I need to change?" Highly repeatable — every time the target feels far, users come back to recalculate. Creates an ongoing goal with a visible path. Pairs naturally with Runway Target (see below).

---

## 9. Runway Target — "My Number" ⭐⭐⭐⭐

User sets a personal runway goal: "I want 12 months of safety by September." The snapshot page shows a simple progress indicator — current vs. target, and whether they're on track. Every snapshot update moves the needle.

Transforms the app from a calculator into a tracker with a destination. Users with active goals have a reason to update their snapshot regularly because progress is visible. The target also personalizes every scenario: "This move gets you to your target 2 months earlier." Pairs naturally with the Reverse Calculator.

---

## 10. Life Pivot Simulator (scenario enhancement) ⭐⭐⭐

A framing layer on top of existing scenarios that reframes "what if I change my finances" as "what if I change my life." Templates cover: switch to freelancing, move to a cheaper city, take a sabbatical, go part-time, return to education.

The key new outputs that don't exist in current scenarios:
- **Transition period** — months before the new income stabilizes
- **Lowest runway point** — worst-case runway during the transition dip
- **Recovery point** — the month when runway returns to pre-pivot level
- **Pivot risk** — Low / Moderate / High, derived from transition length and lowest runway point

These answer "can I survive the transition?" not just "what happens after." Implementation path: add these outputs to existing scenario results rather than building a separate feature.

---

## 11. Spending Decisions (reflective tool) ⭐⭐⭐

A reflective tool for evaluating large structural expenses — not transaction tracking, not daily budgeting. Users add up to 5 major expenses (rent, car lease, gym membership, etc.) with name, amount, and type (recurring / one-time). The app calculates runway impact per year and over a 10-year horizon.

The 10-year framing is the differentiator: "This car lease costs you 8 months of runway over the next decade" reframes an expense as time, consistent with the rest of the app's language. A toggle switches between current state and "without reducible expenses" to show the runway gain from cutting.

**Note:** This is distinct from the Spending Tab above. This is a one-time reflective tool for large structural expenses. The Spending Tab is for daily tracking. Do not merge them.

Strict constraints: no categories, no receipts, no dates, no subscription tracking. The 5-expense limit enforces this discipline. Drop the reflection prompts ("would you choose this again?") — they belong in a wellness app, not here.

---

## 12. Forward Projection — "If Nothing Changes" ⭐⭐⭐

Based on the current snapshot's burn rate, passively show where the user is headed. "At your current rate, you'll enter Caution in approximately 4 months." Shown on the snapshot page as a quiet secondary line — not alarming, just informative.

Creates soft urgency without aggression. Users who see their projected zone shifting will update their snapshot more frequently. Pairs naturally with the Runway Clock — one shows where you are now, the other shows where you're going.

---

## 13. Read-Only Scenario Share Link ⭐⭐⭐

User generates a shareable link for any scenario result — a read-only view of "quit job: 14 months runway, Caution zone, Clarity 64%." Recipient sees the result without needing an account.

Dual purpose: retention (shareable scenarios feel more significant, users revisit them) and acquisition (non-users see the product in action). The calm, premium design of the results page does the marketing. Keep it simple — no interactivity on the shared view, just the result.

---

## 14. "Breathing Room" — Second Key Metric ⭐⭐⭐

Beyond runway months, surface how much discretionary buffer the user has per month: income minus all fixed and recurring costs. Show it as a simple number alongside runway. "You have €380/month of breathing room."

Answers a different but equally important question — not "how long can I last" but "how tight is every month." A second number to track over time. Breathing room improving while runway stays flat is meaningful data. Declining breathing room is an early warning signal.

---

## 15. Partner / Couple Mode ⭐⭐⭐

Two users link accounts and combine or compare their financial data — either as a full merge (combined income/expenses/runway) or side-by-side view. One person's "quit job" scenario now shows household impact, not just individual.

Strongest acquisition feature on the list — one user actively invites another, doubling word-of-mouth surface. Also doubles retention commitment: both people are now invested. Many financial decisions are household decisions — this is the only tool that treats them that way. Complex to build correctly.

---

## 16. Life Timeline (v2 concept) ⭐⭐

A horizontal timeline where users plot major life events over the coming years — buy property, have a child, start a business, move city — each with simple financial parameters (cost, income change, transition period). Easeful simulates how runway evolves through each event sequentially, showing where pressure accumulates and where the situation stabilizes.

Fundamentally different mental model from the current app (right now vs. over years). Represents significant UX and engineering investment. The sequential decision modeling — "apartment then child" compounding differently than either decision alone — is genuinely unique and has no close competitor. Best suited for a future version once the core loop is proven.
