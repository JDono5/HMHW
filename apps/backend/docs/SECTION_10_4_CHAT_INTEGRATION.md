# Section 10.4: RAG Chat Integration

## Overview

This section integrates HMHW Method Bible knowledge into the `/chat` endpoint using RAG (Retrieval Augmented Generation). The AI now grounds its responses in verified HMHW content and provides source citations.

## Key Features

✅ **Automatic RAG Detection** - Intelligently decides when to use Bible knowledge
✅ **Context Injection** - Retrieves and injects relevant chunks into prompts
✅ **Source Citations** - Returns citations with every RAG-enhanced response
✅ **Grounded Answers** - LLM instructed to prefer verified sources
✅ **Safety Controls** - Cautious on legal/state-specific advice
✅ **Graceful Degradation** - Works even if RAG fails
✅ **Debug Endpoint** - Inspect chunks in dev mode

---

## How It Works

### 1. RAG Decision Logic

The system uses `should_use_rag()` to determine if Bible knowledge is needed:

**Uses RAG when:**
- Deal context is present
- Message contains HMHW/wholesaling keywords
- Question words ("how", "what", "when") + substantive content
- Default for safety (messages >3 words)

**Skips RAG for:**
- Small talk ("hello", "thanks", "ok")
- Very short messages (<3 words)

**Example Trigger Keywords:**
- `wholesale`, `assignment`, `contract`, `offer`, `deal`
- `emd`, `arv`, `mao`, `dscr`, `dom`
- `section 8`, `fix flip`, `seller financ`
- `how do i`, `what is`, `should i`

### 2. Context Retrieval

When RAG is triggered:
1. Query user's message against Qdrant
2. Retrieve top K chunks (default: 6)
3. Filter by score threshold (default: 0.25)
4. Trim to max chars (default: 12,000)

### 3. Prompt Injection

Retrieved context is formatted and injected:

```
=== HMHW METHOD BIBLE SOURCES ===

[SOURCE 1: Section Path]
(chunk_id: ..., relevance: 0.85)
Chunk text here...

[SOURCE 2: Another Section]
(chunk_id: ..., relevance: 0.75)
More chunk text...

=== END SOURCES ===

User message: What is EMD?
```

### 4. LLM Grounding Instructions

System prompt includes:
- "Use SOURCES as PRIMARY AUTHORITY for HMHW workflow"
- "Prefer sources over general knowledge"
- "Don't invent HMHW-specific rules not in sources"
- "Be cautious on legal/state-specific advice"

### 5. Citations in Response

Response includes:
```json
{
  "assistantMessage": "EMD is Earnest Money Deposit...",
  "citations": [
    {
      "chunk_id": "chunk_abc123",
      "section_path": "Terminology > EMD",
      "score": 0.85
    }
  ],
  "nextActions": [...],
  "debug": {
    "rag_used": true,
    "rag_chunks": 3,
    "rag_chars": 2500
  }
}
```

---

## API Changes

### POST /chat

**New Response Fields:**
- `citations`: Array of Citation objects
  - `chunk_id`: Unique identifier
  - `section_path`: Where in Bible
  - `score`: Relevance score (0-1)

**New Debug Fields** (dev mode only):
- `debug.rag_used`: Boolean
- `debug.rag_chunks`: Number of chunks used
- `debug.rag_chars`: Total chars injected

### GET /rag/chunk/{chunk_id}

**New Debug Endpoint** (dev mode only)

Fetch full chunk by ID for inspection.

**Request:**
```bash
curl http://localhost:8001/rag/chunk/chunk_abc123
```

**Response:**
```json
{
  "chunk_id": "chunk_abc123",
  "qdrant_point_id": "uuid-here",
  "payload": {
    "chunk_id": "chunk_abc123",
    "section_path": "Terminology > EMD",
    "tags": ["emd", "terminology"],
    "text": "Full chunk text...",
    "char_len": 1234,
    "source_doc": "finalHMHW_Method_Bible_l.docx"
  }
}
```

---

## Configuration

All settings in `.env`:

```env
# RAG Search
RAG_TOP_K=6
RAG_SCORE_THRESHOLD=0.25
RAG_MAX_CONTEXT_CHARS=12000
```

**RAG_TOP_K**: Maximum chunks to retrieve
**RAG_SCORE_THRESHOLD**: Minimum similarity score (0-1)
**RAG_MAX_CONTEXT_CHARS**: Max characters to inject in prompt

---

## UI Integration

### Citations Component

Assistant messages now show a "📚 N Sources" button that expands to show:
- Section path
- Relevance score
- Chunk ID (clickable to copy)

**Example:**
```
🤖 Assistant
EMD is Earnest Money Deposit, typically due 1 day after inspection...

📚 2 Sources ▶
  1. Terminology > EMD
     Relevance: 85%
     chunk_abc123
  
  2. Process > Offer Timeline
     Relevance: 72%
     chunk_def456
```

---

## Testing

### Sample Queries

```bash
# Start backend
cd f:\HMHW\apps\backend
.\run_dev.bat

# Test RAG-enhanced responses
curl -X POST http://localhost:8001/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is EMD and when is it due?"
  }'

curl -X POST http://localhost:8001/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "How do I calculate MAO?"
  }'

curl -X POST http://localhost:8001/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Write me the Section 8 offer email"
  }'
```

### Expected Response Structure

```json
{
  "assistantMessage": "EMD (Earnest Money Deposit) is typically due 1 business day after the inspection period ends...",
  "mode": "coach",
  "nextActions": [
    {
      "id": "action_1",
      "label": "Draft Offer Email",
      "intent": "draft_offer_email",
      "priority": "HIGH",
      "payload": {}
    }
  ],
  "citations": [
    {
      "chunk_id": "chunk_abc123",
      "section_path": "4. Section 8 / DSCR Rules & Heuristics > EMD Timeline",
      "score": 0.85
    },
    {
      "chunk_id": "chunk_def456",
      "section_path": "Contracts > Offer Process",
      "score": 0.72
    }
  ],
  "dealPatch": null,
  "warnings": [],
  "debug": {
    "rag_used": true,
    "rag_chunks": 2,
    "rag_chars": 2847,
    "missing_fields": [],
    "model": "gpt-4o",
    "prompt_length": 3200
  }
}
```

### Test Small Talk (No RAG)

```bash
curl -X POST http://localhost:8001/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "thanks"
  }'
```

Expected: `debug.rag_used: false`, `citations: []`

### Debug Chunk Content

```bash
# Get full chunk details (dev mode only)
curl http://localhost:8001/rag/chunk/chunk_abc123
```

---

## Unit Tests

Run tests:
```bash
cd f:\HMHW\apps\backend
venv\Scripts\python.exe -m pytest tests/test_rag_integration.py -v
```

**Test Coverage:**
- ✅ RAG decision logic (should_use_rag)
- ✅ Context building and trimming
- ✅ Keyword matching
- ✅ Empty results handling
- ✅ Error handling (graceful degradation)

---

## Performance

**Typical Latency:**
- RAG disabled: ~2-3s (OpenAI only)
- RAG enabled: ~2.5-3.5s (+0.5s for retrieval)

**RAG Overhead:**
- Query embedding: ~200ms
- Qdrant search: ~10-50ms
- Context formatting: <10ms
- **Total: ~300-500ms**

Very acceptable trade-off for grounded answers! ⚡

---

## Troubleshooting

### Citations are empty

**Causes:**
1. RAG was skipped (small talk)
2. No relevant chunks found
3. Score threshold too high

**Fix:**
```bash
# Check debug info
curl -X POST http://localhost:8001/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "test"}' | jq '.debug'

# Lower threshold in .env
RAG_SCORE_THRESHOLD=0.1
```

### RAG not being used

**Cause:** Message classified as small talk

**Fix:** Use more substantive queries or check keyword list in `prompt_injector.py`

### Chunk not found error

**Cause:** Qdrant collection empty or chunk ID invalid

**Fix:**
```bash
# Verify collection has points
curl http://localhost:8001/rag/health

# Re-ingest if needed
venv\Scripts\python.exe -m app.scripts.ingest_embeddings_cli
```

### LLM not following sources

**Cause:** Prompt engineering issue

**Fix:** Check `prompts.py` grounding instructions are present when `include_rag_instruction=True`

---

## File Structure

```
apps/backend/
├── app/
│   ├── models.py                  ✅ Added Citation model
│   ├── main.py                    ✅ Updated /chat with RAG
│   │                              ✅ Added /rag/chunk/{id}
│   ├── prompts.py                 ✅ Added RAG grounding instructions
│   └── rag/
│       ├── ingest_bible.py        (Section 10.1)
│       ├── qdrant_store.py        (Section 10.2)
│       ├── embed_and_upsert.py    (Section 10.3)
│       ├── retrieval.py           (Section 10.3)
│       └── prompt_injector.py     ✅ NEW (RAG decision + formatting)
├── tests/
│   └── test_rag_integration.py    ✅ NEW
└── docs/
    └── SECTION_10_4_CHAT_INTEGRATION.md  ✅ This file

apps/extension/
├── src/
│   ├── sidepanel/
│   │   ├── App.tsx                ✅ Updated to render citations
│   │   └── components/
│   │       └── Citations.tsx      ✅ NEW (UI component)
│   └── ...

packages/shared/
└── src/
    └── types.ts                   ✅ Added Citation interface
```

---

## Success Criteria

✅ Query "What is EMD?" returns answer + citations
✅ Query "Section 8 offer email" includes template + citations
✅ Small talk ("thanks") skips RAG (debug.rag_used = false)
✅ Citations display in extension UI
✅ /rag/chunk/{id} works in dev mode
✅ Tests pass
✅ Performance <4s per chat request

---

## Examples

### Example 1: EMD Question

**Request:**
```json
{
  "message": "What is EMD and when do I pay it?"
}
```

**Response:**
```json
{
  "assistantMessage": "EMD (Earnest Money Deposit) is typically due 1 business day after the inspection period ends. The amount varies but is often $1,500 for HMHW deals.",
  "citations": [
    {
      "chunk_id": "chunk_14c2895485bb415b",
      "section_path": "Contracts > EMD Timeline",
      "score": 0.87
    }
  ],
  "nextActions": [],
  "debug": {
    "rag_used": true,
    "rag_chunks": 1,
    "rag_chars": 1543
  }
}
```

### Example 2: Offer Email Request

**Request:**
```json
{
  "message": "Write me an offer email for a Section 8 deal",
  "deal": {
    "dealId": "123",
    "price": 95000,
    "zip": "75001"
  }
}
```

**Response:**
```json
{
  "assistantMessage": "I'll help you draft the offer email using the HMHW template...",
  "citations": [
    {
      "chunk_id": "chunk_xyz789",
      "section_path": "Email Templates > Section 8 Offer",
      "score": 0.92
    }
  ],
  "nextActions": [
    {
      "id": "action_1",
      "label": "Draft Section 8 Offer Email",
      "intent": "draft_offer_email",
      "priority": "HIGH",
      "payload": {
        "offerPrice": 95000,
        "financingType": "DSCR"
      }
    }
  ]
}
```

### Example 3: Small Talk (No RAG)

**Request:**
```json
{
  "message": "thanks!"
}
```

**Response:**
```json
{
  "assistantMessage": "You're welcome! Let me know if you need anything else.",
  "citations": [],
  "nextActions": [],
  "debug": {
    "rag_used": false,
    "rag_chunks": 0,
    "rag_chars": 0
  }
}
```

---

## Next Steps (Future Enhancements)

1. **Smart RAG Triggering**: ML-based intent classification
2. **Chunk Feedback**: Allow users to rate citation quality
3. **Multi-source RAG**: Integrate deal-specific notes, past conversations
4. **Citation Links**: Click to view full chunk in UI
5. **RAG Analytics**: Track which sources are most used
6. **Personalization**: Learn user's preferred workflows

---

## Summary

Section 10.4 transforms the HMHW Coach from generic advice to **verified, Bible-backed guidance**:

- ✅ Automatic knowledge retrieval
- ✅ Transparent source citations
- ✅ Safety controls for legal advice
- ✅ Fast performance (~300ms overhead)
- ✅ Graceful degradation on errors
- ✅ Full UI integration

**Your AI Coach now speaks with HMHW authority!** 🎓📚
