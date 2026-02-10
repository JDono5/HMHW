# HMHW Coach Evaluation Report

**Generated:** 2026-02-10T07:41:21.261652+00:00
**Dataset:** evals\hmhw_golden.jsonl

## Summary

- **Total Cases:** 5
- **Passed:** 3 ✅
- **Failed:** 2 ❌
- **Critical Failed:** 1 🚨

**Pass Rate:** 60.0%

## Bible Content Drift

✅ No previous manifest found - first run

## Failed Cases

| Case ID | Critical | Failures |
|---------|----------|----------|
| `s8_003` |  | must_include_any |
| `s8_004` | 🚨 | must_include_any |

### Top Failed Cases (Details)

#### `s8_003` 

**Failures:**
- **must_include_any**: None of required phrases found: ['section8rent.com', 'rent check', 'beds']
  - Expected: `['section8rent.com', 'rent check', 'beds']`
  - Actual: `none found`

**Debug:**
```json
{
  "intent": "section8_dscr",
  "rag_used": true,
  "rag_chunks": 6,
  "skills_used": true,
  "training_mode": false
}
```

**Response:** DSCR (Debt Service Coverage Ratio) is calculated as monthly rent × 0.75 ÷ PITI. Target DSCR ≥ 1.25 for most lenders. For properties $70k+, DSCR financing is typically available....

#### `s8_004` 🚨 CRITICAL

**Failures:**
- **must_include_any**: None of required phrases found: ["baths don't", 'beds matter', 'ZIP']
  - Expected: `["baths don't", 'beds matter', 'ZIP']`
  - Actual: `none found`

**Debug:**
```json
{
  "intent": "section8_dscr",
  "rag_used": true,
  "rag_chunks": 5,
  "skills_used": true,
  "training_mode": false
}
```

**Response:** DSCR (Debt Service Coverage Ratio) is calculated as monthly rent × 0.75 ÷ PITI. Target DSCR ≥ 1.25 for most lenders. For properties $70k+, DSCR financing is typically available....
