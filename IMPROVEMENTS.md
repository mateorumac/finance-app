# Scenario Improvements

Analysis of all 15 scenario templates. Covers logic gaps, hidden assumptions, missing outputs, and UX weaknesses. Ordered by implementation priority.

---

## Overview

15 templates across 4 categories. Core calculation engine is solid. The main gaps are:
- Hidden assumptions users never see (erodes trust)
- No transition timing (everything applies instantly)
- Recovery/rebuild timelines are never shown after savings events
- Income is never adjusted in risk scenarios
- Presets lack contextual labels

---

## Interpretation Layer

Every scenario results page must end with a structured interpretation block. Format is fixed — no paragraphs, no variation.

### Format

```
[VERDICT LINE]

Savings: €X → €Y
Runway: X → Y months

[CORE INSIGHT — 1 line]

→ [FRAME — 1 plain sentence]
```

**Rules:**
- Verdict uses ✔ for neutral/positive outcomes, ⚠ for tighter situations
- No paragraphs. Max 1 line per section.
- No advisory language ("you should", "consider", "it's better to")
- State facts, frame implications, let the user decide
- Readable in 3–5 seconds

---

### Interpretation Output: `emergency_expense`

**When cash flow is positive (recovery possible):**

```
✔ You can absorb this

Savings: €X → €Y
Runway: X → Y months

Recovery: ~N months at current cash flow

→ This does not change your financial position long-term
```

**When cash flow is zero or negative:**

```
⚠ This reduces your buffer with no active rebuild

Savings: €X → €Y
Runway: X → Y months

Recovery: not automatic — requires income or expense change

→ Your runway is now the main constraint
```

---

### Interpretation Output: `quit_job`

**Zone: Safe**

```
✔ Your savings cover this period

Savings: unchanged
Runway: X months

Break-even: €Y/month needed to sustain indefinitely

→ You have time to make a deliberate next move
```

**Zone: Caution**

```
⚠ Your buffer covers this, but not indefinitely

Savings: unchanged
Runway: X months

Break-even: €Y/month needed to sustain indefinitely

→ A clear timeline for next income matters here
```

**Zone: Stress / Critical**

```
⚠ Savings deplete within X months at current spending

Savings: unchanged
Runway: X months

Break-even: €Y/month needed to sustain indefinitely

→ The runway is the binding constraint
```

---

### Interpretation Output: `inflation`

**Dual-track — always show both, no input required:**

```
⚠ Rising costs reduce your runway

Savings: unchanged
Runway (no wage growth): X → Y months
Runway (with ~3% wage growth): X → Z months

Cost impact: ~€N extra per month

→ Fixed costs (rent, loans) are partially insulated — variable spending takes the full hit
```

---

### Interpretation Output: `cut_expenses`

**Zone improves:**

```
✔ Expense cuts extend your runway

Savings: unchanged
Runway: X → Y months

Mostly from variable spending — fixed costs are largely unchanged

→ [Zone label] — this keeps you within [current/improved] territory
```

**Zone unchanged:**

```
✔ Runway extends, zone unchanged

Savings: unchanged
Runway: X → Y months

To reach [next zone]: ~€N/month more in reductions needed

→ Variable spending is the primary lever here
```

---

### Interpretation Output: `start_investing`

**Buffer stays Safe:**

```
✔ Short-term cushion reduces, long-term position builds

Savings: €X → €Y
Runway: X → Y months

At 7% annual growth: portfolio sustains current lifestyle in ~N years

→ Immediate runway stays within the Safe zone
```

**Buffer drops to Caution:**

```
⚠ Investing reduces your immediate buffer

Savings: €X → €Y
Runway: X → Y months

At 7% annual growth: portfolio sustains current lifestyle in ~N years

→ Runway enters Caution territory — liquidity is the trade-off
```

---

### Interpretation Output: `pay_off_debt`

**Breakeven under 12 months:**

```
✔ Upfront cost recovers quickly

Savings: €X → €Y
Runway: X → Y months

Monthly saving: €N/month — breakeven in ~M months

→ After breakeven, monthly position improves permanently
```

**Breakeven over 12 months:**

```
✔ Debt reduced, cash flow improves

Savings: €X → €Y
Runway: X → Y months

Monthly saving: €N/month — breakeven in ~M months

→ Long-term gain, slower to recover upfront cost
```

---

## Scenario-by-Scenario Findings

### `stay_current_job` — Baseline
- **Status**: Correct by design. No changes needed.
- **Minor**: Results page could make the baseline framing more explicit in tone/copy.

### `quit_job` — Quit Job
- **Gap**: Income zeroes immediately, but work-related expenses (commute, lunches, clothes, memberships) don't drop. Needlessly alarming.
- **Fix**: When `primaryIncome → [0,0]`, also reduce `variableCosts` by ~7% automatically.
- **Output addition**: Interpretation layer (see above) + break-even income line computed from cash flow deficit.
- **Change type**: Logic (single constant in `calculations.ts`) + results interpretation block.

### `quit_job_side_income` — Quit + Side Income
- **Gap**: Side income applies at full rate from month 1. Range slider captures this implicitly via pessimistic estimate — low priority.
- **Fix**: Results note only: "Early months may see lower income as work builds up."
- **Change type**: Copy/results only.

### `cut_expenses` — Cut Expenses
- **Gap (critical)**: Same reduction % applied to both fixed and variable costs. A 30% fixed cut is nearly impossible — model is misleadingly optimistic.
- **Fix**: Asymmetric cuts. For reduction `P%`:
  - `fixedCosts × (1 - P×0.30/100)` — fixed absorbs 30% of cut
  - `variableCosts × (1 - P×1.40/100)` — variable absorbs the rest
- **Output addition**: Interpretation layer (see above) + "to reach next zone: €N/month more" line.
- **Change type**: Logic only in `calculations.ts`, no UI change.

### `new_job_raise` — New Job / Raise
- **Gap**: New income starts day 1. No modeling of job search gap.
- **Fix**: Auto-show sensitivity in results only — no new input: "A 1-month gap would reduce savings by ~€X."
- **Change type**: Results note only.

### `move` — Move to Another City
- **Gap**: `monthlyExpenseChange` only adjusts `fixedCosts`. Cost-of-living changes affect variable spending too.
- **Fix**: Split monthly change — 70% to fixed (housing), 30% to variable (CoL). Applied in `applyAdjustments`.
- **Change type**: Logic only, one line in `calculations.ts`.

### `buy_big` — Big Purchase / Loan
- **Gap**: Financed purchases don't increase `totalDebt` — modeled identically to cash purchases.
- **Short-term fix**: If `monthlyExpenseChange > 0`, add results note: "If financed, actual debt exposure is higher than this model reflects."
- **Change type**: Copy/results only for now.

### `reduce_hours` — Reduce Hours
- **Gap**: Hidden variable cost reduction (`pct/2`) — users don't know why expenses went down.
- **Gap**: Presets have no contextual meaning.
- **Fix**: Preset labels: "20% — one extra day off", "30% — 3-day weeks", "40% — half-time." Surface cost reduction in results.
- **Change type**: Copy/label only.

### `freelance` — Go Freelance
- **Gap**: 10% variable cost increase is hardcoded and invisible.
- **Fix**: Surface assumption in results: "Includes ~10% overhead for freelance costs (tools, software, admin)." No new input.
- **Change type**: Copy/results only.

### `roommate` — Get a Roommate
- **Status**: Already strong. Presets well-calibrated, variable cost reduction realistic.
- **Do not change.**

### `start_investing` — Start Investing
- **Status**: Strongest scenario — 5-year projections, liquidity analysis, sustainability check already exist.
- **Gap**: No crossover/FI milestone — "when does my portfolio sustain my lifestyle?"
- **Fix**: Add: "At 7% annual returns, your portfolio could sustain your current lifestyle in ~N years."
  Formula: `crossoverYears = log(1 + annualExpenses / portfolio) / log(1.07)`
- **Output addition**: Interpretation layer (see above).
- **Change type**: Results section addition only.

### `pay_off_debt` — Pay Off Debt
- **Gap**: Trade-off not visible until after calculation.
- **Fix**: Breakeven framing in results: "Monthly saving of €N/month — upfront cost recovers in ~M months."
  Computed as `payoffAmount / monthlySaving`.
- **Output addition**: Interpretation layer (see above).
- **Change type**: Results only. No logic change.

### `inflation` — Inflation Impact
- **Gap**: Income never adjusted — always pessimistic. Preset labels missing.
- **Fix**: Auto-calculate dual-track (no wage growth vs ~3% wage growth). Preset labels: "5% — moderate", "10% — high", "15% — severe." No new user input.
- **Output addition**: Interpretation layer (see above).
- **Change type**: Logic (second calculation pass) + preset labels + results block.

### `emergency_expense` — Emergency Expense
- **Gap (critical)**: Shows new runway but never answers "how long until I recover?"
- **Fix**: If `monthlyCashFlow > 0`: recovery = `amount / monthlyCashFlow` months.
- **Output addition**: Interpretation layer (see above).
- **Change type**: Results section addition only. No logic change.

### `custom` — Custom Scenario
- **Gap**: Step 3 has no context for what was selected in step 2.
- **Gap**: No suggested name — users name generically, making History/Compare harder.
- **Fix**: Auto-suggest name from enabled fields (e.g., "Higher income + lower fixed costs") as placeholder. Add field summary at top of step 3.
- **Change type**: UX/copy only.

---

## Cross-Scenario Patterns

1. **Hidden assumptions** — `reduce_hours`, `freelance`, `cut_expenses` have hardcoded logic users never see. Erodes trust.
2. **No transition timing** — Everything applies instantly. Sensitivity notes in results (no new inputs) cover the most important cases.
3. **Recovery/rebuild never shown** — After savings events, no scenario shows when funds recover. Highest-value missing output.
4. **Income not adjusted in risk scenarios** — `inflation` now handles this via auto dual-track. No input needed.
5. **Presets lack context** — Small label additions make presets feel much smarter.

---

## Scenarios Already Strong — Do Not Change

- **`roommate`** — Clean, realistic, well-calibrated.
- **`start_investing`** — Foundation solid; FI crossover is the one addition worth making.
- **`stay_current_job`** — Correct as baseline by design.

---

## Prioritized Improvement List

| # | Scenario | Change type | What user gets |
|---|---|---|---|
| 1 | All key scenarios | Interpretation layer | Verdicts, not just data |
| 2 | `emergency_expense` | Results: recovery timeline + interpretation | Anxiety → reassurance |
| 3 | `quit_job` | Logic: 7% variable reduction + break-even line | Realistic, less alarming |
| 4 | `inflation` | Logic: auto dual-track + preset labels | Risk assessment, not just impact |
| 5 | `cut_expenses` | Logic: asymmetric fixed/variable reduction | Removes biggest accuracy flaw |
| 6 | `start_investing` | Results: FI crossover milestone + interpretation | Answers the real question |
| 7 | `pay_off_debt` | Results: breakeven framing + interpretation | Makes trade-off immediately clear |
| 8 | `move` | Logic: split monthly change to variable too | One line, meaningfully more accurate |
| 9 | `buy_big` | Copy: financed purchase disclaimer | Honest without complexity |
| 10 | `reduce_hours` | Copy: contextual preset labels | "20% = Fridays off" |
| 11 | `freelance` | Copy: surface hidden 10% assumption | Transparency without new input |
| 12 | `new_job_raise` | Copy: 1-month gap sensitivity note | Realism without new input |
| 13 | `custom` | UX: auto-name + step 3 field summary | History/Compare more useful |

---

## Recommended Top 5 (Implement First)

1. **Interpretation layer** — Apply structured format to `emergency_expense`, `quit_job`, `inflation`, `cut_expenses`, `start_investing`, `pay_off_debt`. Results-only change across 6 scenarios.
2. **`emergency_expense` recovery timeline** — One calculation (`amount / monthlyCashFlow`), one results line. Highest emotional payoff.
3. **`cut_expenses` asymmetric logic** — Single function change in `calculations.ts`. Removes the biggest accuracy flaw with no UI change.
4. **`inflation` dual-track** — Second calculation pass with ~3% wage growth assumption. Auto-shown, no input.
5. **`start_investing` FI crossover** — One formula, one results line. Answers the question every investing user is actually asking.
