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

---

## Scenario-by-Scenario Findings

### `stay_current_job` — Baseline
- **Status**: Correct by design. No changes needed.
- **Minor**: Results page could make the baseline framing more explicit in tone/copy.

### `quit_job_side_income` — Quit + Side Income
- **Gap**: Side income applies at full rate from month 1. Range slider captures this implicitly via pessimistic estimate — low priority.
- **Fix**: Results note only: "Early months may see lower income as work builds up."
- **Change type**: Copy/results only.

### `roommate` — Get a Roommate
- **Status**: Already strong. Presets well-calibrated, variable cost reduction realistic.
- **Do not change.**

### `custom` — Custom Scenario
- **Gap**: Step 3 has no context for what was selected in step 2.
- **Gap**: No suggested name — users name generically, making History/Compare harder.
- **Fix**: Auto-suggest name from enabled fields (e.g., "Higher income + lower fixed costs") as placeholder. Add field summary at top of step 3.
- **Change type**: UX/copy only.

---

## Cross-Scenario Patterns

1. **Hidden assumptions** — `reduce_hours` has hardcoded logic users never see. Erodes trust.
2. **No transition timing** — Everything applies instantly. Sensitivity notes in results (no new inputs) cover the most important cases.
3. **Recovery/rebuild never shown** — After large purchases, no scenario shows when funds recover.
4. **Income not adjusted in risk scenarios** — handled via auto dual-track. No input needed.
5. **Presets lack context** — Small label additions make presets feel much smarter.

---

## Scenarios Already Strong — Do Not Change

- **`roommate`** — Clean, realistic, well-calibrated.
- **`start_investing`** — Complete. FI crossover + interpretation layer implemented.
- **`stay_current_job`** — Correct as baseline by design.

---

## Prioritized Improvement List

| # | Scenario | Change type | What user gets |
|---|---|---|---|
| 1 | `custom` | UX: auto-name + step 3 field summary | History/Compare more useful |

---

## Recommended Top 5 (Implement First)

1. **`custom` auto-name + step 3 summary** — Makes History/Compare more useful.
