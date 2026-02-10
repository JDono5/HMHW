# Section 10.3: Embeddings & RAG Search

## Overview

This section generates OpenAI embeddings for the 81 HMHW Bible chunks and upserts them into Qdrant for semantic search.

## Prerequisites

✅ Section 10.1 complete (Bible chunks at `F:\HMHW\data\bible_chunks.jsonl`)
✅ Section 10.2 complete (Qdrant running on localhost:6333)
✅ OpenAI API key configured in `.env`

## Quick Start

### 1. Ensure Qdrant is Running

```bash
cd f:\HMHW\apps\backend
infra\qdrant\run_qdrant.bat
```

Verify in browser: http://localhost:6333/dashboard

### 2. Run Embedding Ingestion

```bash
cd f:\HMHW\apps\backend
venv\Scripts\python.exe -m app.scripts.ingest_embeddings_cli
```

This will:
- ✅ Load 81 chunks from JSONL
- ✅ Generate embeddings using `text-embedding-3-small`
- ✅ Upsert vectors to Qdrant collection
- ✅ Print summary statistics

**Expected Output:**

```
============================================================
HMHW Bible Embeddings Ingestion CLI
============================================================
✓ OpenAI API key configured
✓ Chunks file found: F:\HMHW\data\bible_chunks.jsonl
Checking Qdrant connection at http://localhost:6333...
✓ Qdrant is healthy

2026-02-10 01:00:00 - app.rag.embed_and_upsert - INFO - Loading chunks from: F:\HMHW\data\bible_chunks.jsonl
2026-02-10 01:00:00 - app.rag.embed_and_upsert - INFO - Loaded 81 chunks (0 skipped)
2026-02-10 01:00:00 - app.rag.embed_and_upsert - INFO - Generating embeddings for 81 texts using text-embedding-3-small
2026-02-10 01:00:00 - app.rag.embed_and_upsert - INFO - Batch size: 64
2026-02-10 01:00:01 - app.rag.embed_and_upsert - INFO - Processing batch 1/2 (64 texts)
2026-02-10 01:00:05 - app.rag.embed_and_upsert - INFO -   ✓ Batch 1 complete (64/81 total)
2026-02-10 01:00:05 - app.rag.embed_and_upsert - INFO - Processing batch 2/2 (17 texts)
2026-02-10 01:00:07 - app.rag.embed_and_upsert - INFO -   ✓ Batch 2 complete (81/81 total)
2026-02-10 01:00:07 - app.rag.embed_and_upsert - INFO - ✓ Generated 81 embeddings
2026-02-10 01:00:07 - app.rag.embed_and_upsert - INFO - Upserting 81 points to collection 'hmhw_bible_chunks'
2026-02-10 01:00:07 - app.rag.embed_and_upsert - INFO - Ensuring collection exists...
2026-02-10 01:00:07 - app.rag.qdrant_store - INFO - Collection 'hmhw_bible_chunks' already exists
2026-02-10 01:00:07 - app.rag.embed_and_upsert - INFO - Upserting 81 points...
2026-02-10 01:00:07 - app.rag.embed_and_upsert - INFO -   Upserting batch 1/1
2026-02-10 01:00:08 - app.rag.embed_and_upsert - INFO - ✓ Upserted 81 points in 1.23s

============================================================
INGESTION COMPLETE
============================================================
Chunks file:   F:\HMHW\data\bible_chunks.jsonl
Collection:    hmhw_bible_chunks
Model:         text-embedding-3-small

Total chunks:  81
Embedded:      81
Upserted:      81
Skipped:       0
Duration:      8.45s

Qdrant collection now has: 81 points

Verify in Qdrant dashboard:
  http://localhost:6333/dashboard

Test search:
  curl "http://localhost:8001/rag/search?q=What+is+DSCR"

============================================================
```

**Duration:** ~8-15 seconds for 81 chunks (depends on network/API speed)

### 3. Verify in Qdrant Dashboard

Open: http://localhost:6333/dashboard

- Click on `hmhw_bible_chunks` collection
- Verify: **Points count: 81**
- Click "Points" tab to browse vectors
- Each point should have payload with: `chunk_id`, `text`, `section_path`, `tags`, etc.

### 4. Test Search Endpoint

Start backend (if not running):
```bash
cd f:\HMHW\apps\backend
.\run_dev.bat
```

Test search:
```bash
curl "http://localhost:8001/rag/search?q=What+is+DSCR"
```

Or in browser:
```
http://localhost:8001/rag/search?q=What%20is%20DSCR
```

**Expected Response:**
```json
{
  "q": "What is DSCR",
  "k": 6,
  "min_score": 0.25,
  "results": [
    {
      "score": 0.823,
      "chunk_id": "chunk_abc123",
      "section_path": "4. Section 8 / DSCR Rules & Heuristics",
      "tags": ["dscr", "financing", "analysis"],
      "char_len": 1543,
      "source_doc": "finalHMHW_Method_Bible_l.docx",
      "text_preview": "DSCR (Debt Service Coverage Ratio) is calculated as..."
    }
  ]
}
```

## CLI Options

### Basic Usage
```bash
python -m app.scripts.ingest_embeddings_cli
```

### Limit (Testing)
Process only first N chunks:
```bash
python -m app.scripts.ingest_embeddings_cli --limit 10
```

### Dry Run
Generate embeddings but skip upsert:
```bash
python -m app.scripts.ingest_embeddings_cli --dry-run
```

### Recreate Collection (DANGER)
Delete and recreate collection:
```bash
python -m app.scripts.ingest_embeddings_cli --recreate
```
**⚠️ This deletes ALL existing vectors! Requires confirmation.**

## RAG Search API

### Endpoint: `GET /rag/search`

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `q` | string | (required) | Search query text |
| `k` | integer | 6 | Number of results to return |
| `min_score` | float | 0.25 | Minimum similarity score (0-1) |
| `include_text` | boolean | false | Return full text (vs preview) |

### Examples

**Basic Search:**
```bash
curl "http://localhost:8001/rag/search?q=How+to+calculate+MAO"
```

**More Results:**
```bash
curl "http://localhost:8001/rag/search?q=seller+finance&k=10"
```

**Higher Threshold:**
```bash
curl "http://localhost:8001/rag/search?q=EMD+escrow&min_score=0.5"
```

**Include Full Text:**
```bash
curl "http://localhost:8001/rag/search?q=DSCR&include_text=true"
```

### Response Format

```json
{
  "q": "search query",
  "k": 6,
  "min_score": 0.25,
  "results": [
    {
      "score": 0.823,
      "chunk_id": "chunk_abc123",
      "section_path": "Section > Subsection",
      "tags": ["tag1", "tag2"],
      "char_len": 1543,
      "source_doc": "finalHMHW_Method_Bible_l.docx",
      "text_preview": "First 400 chars of text..."
    }
  ]
}
```

**With `include_text=true`:**
- `"text_preview"` replaced with `"text"` (full content)

## Sample Queries

Test these to verify RAG is working:

### Deal Structure
```bash
curl "http://localhost:8001/rag/search?q=What+is+EMD+and+when+is+it+due"
curl "http://localhost:8001/rag/search?q=How+do+we+calculate+ARV+and+MAO"
curl "http://localhost:8001/rag/search?q=DSCR+loan+requirements"
```

### State Rules
```bash
curl "http://localhost:8001/rag/search?q=state+restrictions+wholesaling"
curl "http://localhost:8001/rag/search?q=Texas+contract+requirements"
```

### Creative Finance
```bash
curl "http://localhost:8001/rag/search?q=seller+financing+terms"
curl "http://localhost:8001/rag/search?q=subject+to+existing+mortgage"
```

### Section 8
```bash
curl "http://localhost:8001/rag/search?q=Section+8+voucher+requirements"
curl "http://localhost:8001/rag/search?q=rent+limits+for+Section+8"
```

### Email Templates
```bash
curl "http://localhost:8001/rag/search?q=offer+email+template"
curl "http://localhost:8001/rag/search?q=follow+up+email+after+inspection"
```

## Configuration

All settings in `.env`:

```env
# Embedding model
EMBEDDING_MODEL=text-embedding-3-small

# Chunks file path
BIBLE_CHUNKS_PATH=F:\HMHW\data\bible_chunks.jsonl

# Search parameters
RAG_TOP_K=6                    # Number of results
RAG_SCORE_THRESHOLD=0.25       # Min similarity (0-1)
RAG_MAX_CONTEXT_CHARS=12000    # Max chars for chat context
```

## Idempotency & Re-ingestion

**Re-running is safe:**
- Uses `chunk_id` as point ID (deterministic)
- Qdrant `upsert` updates existing points
- No duplicates created

**When to re-ingest:**
- Bible content updated (re-run Section 10.1 first)
- Want to use different embedding model
- Collection was accidentally deleted

**How to re-ingest:**
```bash
cd f:\HMHW\apps\backend
venv\Scripts\python.exe -m app.scripts.ingest_embeddings_cli
```

## Troubleshooting

### Error: "OPENAI_API_KEY not configured"

**Fix:** Add to `.env`:
```env
OPENAI_API_KEY=sk-...
```

### Error: "Qdrant is not accessible"

**Fix:** Start Qdrant:
```bash
cd f:\HMHW\apps\backend
infra\qdrant\run_qdrant.bat
```

### Error: "Chunks file not found"

**Fix:** Run Bible ingestion first:
```bash
venv\Scripts\python.exe -m app.scripts.ingest_bible_cli
```

### Error: "Rate limit hit" (429)

**Cause:** OpenAI API rate limits

**Fix:** The script auto-retries with exponential backoff. If it persists:
- Wait a few minutes
- Use `--limit 10` to test with fewer chunks
- Check OpenAI usage dashboard

### Search returns 0 results

**Causes:**
1. Collection is empty (check dashboard)
2. `min_score` too high (try `min_score=0.1`)
3. Query too specific or unrelated to Bible content

**Fix:**
```bash
# Check collection
curl http://localhost:6333/collections/hmhw_bible_chunks

# Lower threshold
curl "http://localhost:8001/rag/search?q=test&min_score=0.1"
```

### Embeddings too slow

**Optimization:**
- Default batch size: 64
- Embedding generation: ~5-10s for 81 chunks
- Network latency affects speed
- Consider caching embeddings if re-running frequently

## Cost Estimate

**OpenAI Embeddings Pricing** (as of Feb 2026):
- Model: `text-embedding-3-small`
- Cost: ~$0.00002 per 1K tokens

**For 81 chunks (~180K tokens total):**
- **Cost: ~$0.0036** (less than half a cent)
- Re-ingestion: same cost each time

**Typical usage:**
- Initial ingestion: $0.0036
- Monthly re-ingestion (if Bible updated): $0.0036
- Very affordable for this use case

## Retrieval Helper (For Chat Integration)

**Module:** `app/rag/retrieval.py`

### `retrieve_context(query, top_k, min_score)`
Returns list of matching chunks with full metadata.

### `format_context_for_prompt(chunks, max_chars)`
Formats chunks into prompt-ready context string.

**Usage in future /chat integration (Section 10.4):**
```python
from app.rag.retrieval import retrieve_context, format_context_for_prompt

# Retrieve relevant chunks
chunks = retrieve_context("user query", top_k=6)

# Format for LLM prompt
context = format_context_for_prompt(chunks, max_chars=12000)

# Inject into system/user prompt
prompt = f"{context}\n\nUser: {user_message}"
```

## API Endpoints Summary

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/health` | GET | Backend health |
| `/rag/health` | GET | Qdrant + collection status |
| `/rag/search` | GET | Semantic search |
| `/chat` | POST | AI chat (existing) |
| `/vision` | POST | Photo analysis (existing) |

## File Structure

```
apps/backend/
├── app/
│   ├── rag/
│   │   ├── ingest_bible.py         # Section 10.1
│   │   ├── qdrant_store.py         # Section 10.2
│   │   ├── embed_and_upsert.py     # NEW (embeddings)
│   │   └── retrieval.py            # NEW (search helper)
│   ├── scripts/
│   │   ├── ingest_bible_cli.py
│   │   └── ingest_embeddings_cli.py  # NEW
│   ├── settings.py                 # UPDATED
│   └── main.py                     # UPDATED (/rag/search)
├── tests/
│   └── test_rag_search_format.py   # NEW
└── docs/
    ├── SECTION_10_1_INGESTION.md
    ├── SECTION_10_2_QDRANT.md
    └── SECTION_10_3_EMBEDDINGS.md  # This file
```

## Success Criteria

✅ 81 chunks embedded successfully
✅ Qdrant collection shows 81 points
✅ `/rag/search` returns relevant matches
✅ Re-ingestion is idempotent (no duplicates)
✅ Sample queries return expected results

## Next Steps (Section 10.4)

1. **Integrate RAG into `/chat`:**
   - Detect when Bible knowledge would help
   - Retrieve relevant chunks
   - Inject into prompt context
   - LLM responds with Bible-backed answers

2. **Smart retrieval logic:**
   - Analyze user query intent
   - Determine if RAG needed
   - Handle no-results gracefully

3. **UI indicators:**
   - Show "📚 Using Bible knowledge" badge
   - Display source sections used
   - Allow user to view full chunks

## Testing Checklist

- [ ] Qdrant running and accessible
- [ ] Collection created with 81 points
- [ ] `/rag/health` returns `qdrant_ok: true`
- [ ] `/rag/search?q=DSCR` returns results
- [ ] `/rag/search?q=EMD` returns results
- [ ] `/rag/search?q=seller+finance` returns results
- [ ] Re-running ingestion updates (not duplicates)
- [ ] Search with `min_score=0.8` filters correctly
- [ ] Search with `include_text=true` returns full text

## Common Workflows

### Fresh Setup
```bash
# 1. Start Qdrant
infra\qdrant\run_qdrant.bat

# 2. Ingest embeddings
venv\Scripts\python.exe -m app.scripts.ingest_embeddings_cli

# 3. Test search
curl "http://localhost:8001/rag/search?q=DSCR"
```

### Update Bible Content
```bash
# 1. Re-ingest Bible chunks (Section 10.1)
venv\Scripts\python.exe -m app.scripts.ingest_bible_cli

# 2. Re-generate embeddings
venv\Scripts\python.exe -m app.scripts.ingest_embeddings_cli --recreate

# 3. Verify count
curl http://localhost:8001/rag/health
```

### Debug Search Quality
```bash
# Lower threshold to see more results
curl "http://localhost:8001/rag/search?q=test&min_score=0.1&k=10"

# Get full text to inspect
curl "http://localhost:8001/rag/search?q=test&include_text=true"

# Check Qdrant directly
curl http://localhost:6333/collections/hmhw_bible_chunks
```

---

**Ready for Section 10.4: Chat Integration!** 🚀
