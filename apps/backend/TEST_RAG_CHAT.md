# Quick Test: RAG Chat Integration

## Prerequisites

✅ Qdrant running with 81 embeddings
✅ Backend running on localhost:8001
✅ Extension loaded in Chrome

---

## Test Commands

### 1. Test RAG-Enhanced Responses

```bash
# EMD Question (should use RAG)
curl -X POST http://localhost:8001/chat -H "Content-Type: application/json" -d "{\"message\": \"What is EMD and when is it due?\"}" | jq

# MAO Calculation (should use RAG)
curl -X POST http://localhost:8001/chat -H "Content-Type: application/json" -d "{\"message\": \"How do I calculate MAO?\"}" | jq

# Offer Email (should use RAG)
curl -X POST http://localhost:8001/chat -H "Content-Type: application/json" -d "{\"message\": \"Write me an offer email for Section 8\"}" | jq

# Small Talk (should skip RAG)
curl -X POST http://localhost:8001/chat -H "Content-Type: application/json" -d "{\"message\": \"thanks\"}" | jq '.debug.rag_used'
```

### 2. Check Citations

```bash
# Should have citations array with length > 0
curl -X POST http://localhost:8001/chat -H "Content-Type: application/json" -d "{\"message\": \"What is DSCR?\"}" | jq '.citations'
```

Expected:
```json
[
  {
    "chunk_id": "chunk_abc123",
    "section_path": "4. Section 8 / DSCR Rules",
    "score": 0.85
  }
]
```

### 3. Inspect Chunk (Dev Mode Only)

```bash
# Get full chunk details
curl http://localhost:8001/rag/chunk/chunk_14c2895485bb415b | jq
```

### 4. Check Debug Info

```bash
# View RAG usage stats
curl -X POST http://localhost:8001/chat -H "Content-Type: application/json" -d "{\"message\": \"What is ARV?\"}" | jq '.debug'
```

Expected:
```json
{
  "missing_fields": [],
  "model": "gpt-4o",
  "prompt_length": 3247,
  "rag_used": true,
  "rag_chunks": 3,
  "rag_chars": 2847
}
```

---

## Extension UI Test

1. Open Chrome Extension side panel
2. Type: "What is EMD?"
3. Send message
4. Look for assistant response
5. Below message, see: **"📚 2 Sources ▶"**
6. Click to expand
7. Should show:
   - Section paths
   - Relevance scores
   - Chunk IDs (clickable)

---

## Expected Behavior

### RAG Should Trigger For:
- ✅ "What is EMD?"
- ✅ "How do I calculate MAO?"
- ✅ "Tell me about Section 8"
- ✅ "Write me an offer email"
- ✅ "What's the wholesale process?"
- ✅ Any question with deal context

### RAG Should Skip For:
- ❌ "hello"
- ❌ "thanks"
- ❌ "ok"
- ❌ "yes"
- ❌ Very short messages (<3 words)

---

## Verify Success

```bash
# 1. Qdrant has vectors
curl http://localhost:8001/rag/health | jq '.collection_info.points_count'
# Should show: 81

# 2. RAG is being used
curl -X POST http://localhost:8001/chat -H "Content-Type: application/json" -d "{\"message\": \"What is EMD?\"}" | jq '.debug.rag_used'
# Should show: true

# 3. Citations are returned
curl -X POST http://localhost:8001/chat -H "Content-Type: application/json" -d "{\"message\": \"What is EMD?\"}" | jq '.citations | length'
# Should show: > 0
```

---

## Troubleshoot

### No citations returned

```bash
# Check if RAG was used
curl -X POST http://localhost:8001/chat -H "Content-Type: application/json" -d "{\"message\": \"What is EMD?\"}" | jq '.debug'

# If rag_used = false, try more specific query
# If rag_used = true but citations = [], check Qdrant:
curl http://localhost:8001/rag/health
```

### Qdrant empty

```bash
# Re-ingest embeddings
cd f:\HMHW\apps\backend
venv\Scripts\python.exe -m app.scripts.ingest_embeddings_cli
```

### Extension not showing citations

```bash
# Rebuild
cd f:\HMHW
npm run build:extension

# Reload extension in Chrome (chrome://extensions/)
```

---

## Success Indicators

✅ EMD query returns citations (length > 0)
✅ Small talk returns empty citations
✅ `debug.rag_used` is true for substantive queries
✅ `debug.rag_chunks` shows 1-6
✅ Extension shows "📚 N Sources" button
✅ Clicking expands to show section paths

**RAG Chat Integration is working!** 🎉
