# Section 10.6: Evaluation Harness + Regression Suite

## Overview

The evaluation harness provides automated regression testing for the HMHW Coach backend. It runs a golden dataset of test cases against the `/chat` endpoint and validates:

- Intent routing correctness
- RAG citation behavior
- Skills pack injection
- NextActions schema
- Training mode responses
- Phrase/content requirements

## Quick Start

### Run Evaluations

```cmd
# From backend directory
cd f:\HMHW\apps\backend

# Run with batch script (recommended)
scripts\run_evals.bat

# Or run directly with Python
venv\Scripts\python.exe -m app.evals.eval_runner --dataset evals\hmhw_golden.jsonl --outdir evals\results --mock
```

### View Results

- **JSON Report**: `evals/results/latest.json` - Machine-readable results
- **Markdown Report**: `evals/results/latest.md` - Human-readable summary

## Architecture

### Components

1. **Golden Dataset** (`evals/hmhw_golden.jsonl`)
   - ~60 test cases in JSONL format
   - Covers all intent categories
   - Includes critical and non-critical tests

2. **Eval Runner** (`app/evals/eval_runner.py`)
   - Loads test cases
   - Uses FastAPI TestClient for internal testing
   - Evaluates responses
   - Generates reports

3. **Bible Manifest** (`app/rag/bible_manifest.py`)
   - Tracks chunk count and hash
   - Detects content drift
   - Updated after ingestion

4. **Mock OpenAI** (`app/evals/mock_openai.py`)
   - Deterministic responses for testing
   - Enabled with `EVAL_FAKE_LLM=1`

## Golden Dataset Format

Each line in `evals/hmhw_golden.jsonl`:

```json
{
  "id": "unique_case_id",
  "message": "user message",
  "deal": { },
  "request_overrides": {
    "trainingMode": true,
    "trainingScenario": "call_agent"
  },
  "expected": {
    "intent": "fix_and_flip",
    "must_cite": true,
    "min_citations": 1,
    "skills_used": true,
    "must_include_any": ["ARV", "0.7", "70%"],
    "must_include_all": ["MAO", "rehab"],
    "must_not_include_any": ["calendar days"],
    "max_tokens_hint": 0
  },
  "critical": true
}
```

### Field Descriptions

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique test case identifier |
| `message` | string | User's message to send to `/chat` |
| `deal` | object | Optional deal context |
| `request_overrides` | object | Additional request fields (e.g., training mode) |
| `expected.intent` | string | Expected intent from router |
| `expected.must_cite` | boolean | Whether RAG should be used |
| `expected.min_citations` | number | Minimum citation count |
| `expected.skills_used` | boolean\|null | Whether skills should be injected |
| `expected.must_include_any` | array | At least one phrase must appear |
| `expected.must_include_all` | array | All phrases must appear |
| `expected.must_not_include_any` | array | No phrases should appear |
| `critical` | boolean | If true, failure causes exit code 1 |

## Adding New Test Cases

### 1. Identify Test Scenario

Choose the category:
- Section 8 / DSCR (`section8_dscr`)
- Fix & Flip (`fix_and_flip`)
- Seller Finance (`creative_seller_finance`)
- Subject-To (`creative_subject_to`)
- Contracts (`contracts_forms`)
- Negotiation (`negotiation`)
- Submission (`dispo_submission`)
- Small Talk (`small_talk`)

### 2. Write Test Case

```json
{
  "id": "ff_011",
  "message": "How do I calculate assignment fee?",
  "expected": {
    "intent": "fix_and_flip",
    "must_cite": true,
    "min_citations": 1,
    "skills_used": true,
    "must_include_any": ["MAO", "assignment", "fee"]
  },
  "critical": false
}
```

### 3. Add to Dataset

Append to `evals/hmhw_golden.jsonl` as a single line (no formatting).

### 4. Run and Verify

```cmd
scripts\run_evals.bat
```

Check `evals/results/latest.md` for results.

## Evaluation Checks

The runner performs these validations:

### 1. Intent Match
Compares `response.debug.intent` with `expected.intent`.

### 2. RAG Citations
- Checks `response.debug.rag_used` if `must_cite` is true
- Validates citation count >= `min_citations`

### 3. Skills Injection
Checks `response.debug.skills_used` matches expected.

### 4. Phrase Checks
- **must_include_any**: At least one phrase in response (case-insensitive)
- **must_include_all**: All phrases in response
- **must_not_include_any**: No phrases in response

### 5. NextActions Schema
Validates each action has:
- `id` (string)
- `label` (string)
- `intent` (valid intent)
- `priority` ("HIGH", "MED", or "LOW")
- `payload` (optional)

### 6. Training Response
If training mode + grading requested, validates:
- `training.score` (0-100)
- `training.strengths` (array)
- `training.misses` (array)
- `training.better_lines` (array)
- `training.next_drill` (string)

## Bible Drift Detection

### How It Works

1. **During Ingestion**: `ingest_bible_cli.py` writes `bible_manifest.json`
   ```json
   {
     "source_doc": "HMHW Method Bible",
     "chunk_count": 81,
     "chunk_ids_hash": "abc123...",
     "chunk_ids_sample": ["chunk_...", ...],
     "created_at": "2026-02-09T..."
   }
   ```

2. **During Eval**: Runner compares current manifest with `bible_manifest.prev.json`

3. **Report**: Shows if Bible content changed

### Manual Manifest Update

```cmd
cd f:\HMHW\apps\backend
venv\Scripts\python.exe -m app.rag.bible_manifest
```

### Mark Current as Previous

```cmd
cd F:\HMHW\data
copy bible_manifest.json bible_manifest.prev.json
```

## Reports

### JSON Report (`latest.json`)

```json
{
  "summary": {
    "total_cases": 62,
    "passed": 60,
    "failed": 2,
    "critical_failed": 0,
    "bible_drift_detected": false,
    "timestamp": "2026-02-09T..."
  },
  "bible_drift": {
    "changed": false,
    "message": "Bible content unchanged"
  },
  "results": [
    {
      "id": "s8_001",
      "passed": true,
      "critical": true,
      "failures": [],
      "debug_summary": {...},
      "response_time_ms": 123.45
    }
  ]
}
```

### Markdown Report (`latest.md`)

Includes:
- Summary stats (pass rate, critical failures)
- Bible drift status
- Failed cases table
- Top 10 failures with details
- Debug info for each failure

## Mock Mode

For testing without OpenAI API calls:

```cmd
set EVAL_FAKE_LLM=1
venv\Scripts\python.exe -m app.evals.eval_runner --mock
```

Mock responses:
- Deterministic outputs
- Detect training mode
- Detect RAG sources
- Return valid schema

## CLI Options

```
python -m app.evals.eval_runner [OPTIONS]

Options:
  --dataset PATH    Path to golden dataset JSONL (default: evals/hmhw_golden.jsonl)
  --outdir PATH     Output directory for results (default: evals/results)
  --strict          Fail on any failure (not just critical)
  --limit N         Run only first N cases
  --mock            Use mock OpenAI client
```

## Exit Codes

- **0**: Success (all critical tests passed)
- **1**: Failure (critical tests failed OR --strict and any test failed)

## Integration with CI/CD

### GitHub Actions (Example)

```yaml
- name: Run Evaluations
  run: |
    cd apps/backend
    set EVAL_FAKE_LLM=1
    python -m app.evals.eval_runner --strict
```

### Pre-Commit Hook (Example)

```bash
#!/bin/bash
cd apps/backend
export EVAL_FAKE_LLM=1
python -m app.evals.eval_runner --limit 10 --strict
```

## Troubleshooting

### "Dataset not found"
Ensure `evals/hmhw_golden.jsonl` exists in backend directory.

### "Invalid JSON at line X"
Check JSONL formatting - each line must be valid JSON with no formatting.

### "OpenAI API error"
Enable mock mode: `set EVAL_FAKE_LLM=1` or `--mock` flag.

### "Qdrant not running"
Mock mode doesn't require Qdrant. For real testing, start Qdrant first.

### "All tests failing"
Check backend is importable: `python -c "from app.main import app"`

## Performance

- Mock mode: ~1-2 seconds per case
- Real mode: ~5-10 seconds per case (OpenAI latency)
- Full suite (60 cases): ~1-2 minutes (mock), ~5-10 minutes (real)

## Best Practices

1. **Keep golden cases focused**: One concept per test
2. **Use critical sparingly**: Reserve for must-pass scenarios
3. **Update after Bible changes**: Re-baseline expected content
4. **Run before major changes**: Catch regressions early
5. **Review failures carefully**: False positives indicate test issues

## File Structure

```
apps/backend/
├── app/
│   ├── evals/
│   │   ├── __init__.py
│   │   ├── eval_runner.py       # Main runner
│   │   ├── eval_types.py        # Pydantic models
│   │   ├── eval_utils.py        # Validation utilities
│   │   └── mock_openai.py       # Mock OpenAI client
│   └── rag/
│       └── bible_manifest.py    # Manifest utilities
├── evals/
│   ├── hmhw_golden.jsonl        # Golden dataset
│   └── results/
│       ├── latest.json          # JSON report
│       └── latest.md            # Markdown report
├── scripts/
│   └── run_evals.bat            # Windows runner
├── tests/
│   └── test_evals_utils.py      # Unit tests
└── docs/
    └── SECTION_10_6_EVALS.md    # This file
```

## Future Enhancements

- **Performance tracking**: Track response times over time
- **Flaky test detection**: Identify non-deterministic failures
- **Coverage gaps**: Suggest missing test scenarios
- **Auto-generation**: Generate tests from real user queries
- **Parallel execution**: Run cases concurrently
- **Web UI**: Interactive results viewer

---

**Section 10.6 Complete!** Your HMHW Coach now has comprehensive regression testing! 🧪
