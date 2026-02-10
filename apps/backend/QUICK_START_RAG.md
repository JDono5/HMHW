# Quick Start: RAG Search (Section 10.3)

## Complete Setup in 3 Steps

### Step 1: Start Qdrant
```bash
cd f:\HMHW\apps\backend
infra\qdrant\run_qdrant.bat
```

**Verify:** http://localhost:6333/dashboard

---

### Step 2: Ingest Embeddings
```bash
cd f:\HMHW\apps\backend
venv\Scripts\python.exe -m app.scripts.ingest_embeddings_cli
```

**Expected:** ~8-15 seconds, 81 chunks embedded

---

### Step 3: Test Search
```bash
# Start backend (if not running)
cd f:\HMHW\apps\backend
.\run_dev.bat

# In another terminal, test:
curl "http://localhost:8001/rag/search?q=What+is+DSCR"
```

**Or browser:**
```
http://localhost:8001/rag/search?q=What%20is%20DSCR
```

---

## Expected Responses

### `/rag/health` (Before Ingestion)
```json
{
  "qdrant_ok": true,
  "qdrant_url": "http://localhost:6333",
  "collection_name": "hmhw_bible_chunks",
  "collection_exists": true,
  "collection_info": {
    "points_count": 0
  }
}
```

### `/rag/health` (After Ingestion)
```json
{
  "qdrant_ok": true,
  "qdrant_url": "http://localhost:6333",
  "collection_name": "hmhw_bible_chunks",
  "collection_exists": true,
  "collection_info": {
    "name": "hmhw_bible_chunks",
    "vector_size": 1536,
    "distance": "COSINE",
    "points_count": 81,
    "indexed_vectors_count": 81
  }
}
```

### `/rag/search?q=What+is+DSCR`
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
    },
    {
      "score": 0.756,
      "chunk_id": "chunk_xyz789",
      "section_path": "Terminology > DSCR Loan",
      "tags": ["dscr", "terminology", "financing"],
      "char_len": 891,
      "source_doc": "finalHMHW_Method_Bible_l.docx",
      "text_preview": "A DSCR loan is a debt service coverage ratio loan..."
    }
  ]
}
```

---

## Confirm in Qdrant Dashboard

1. Open: http://localhost:6333/dashboard
2. Click: `hmhw_bible_chunks` collection
3. Verify: **Points: 81**
4. Click: "Points" tab
5. Browse: Vector payloads with full text

---

## More Test Queries

```bash
# Deal calculations
curl "http://localhost:8001/rag/search?q=How+to+calculate+MAO"
curl "http://localhost:8001/rag/search?q=What+is+EMD"

# Financing
curl "http://localhost:8001/rag/search?q=seller+finance+terms"

# Contracts
curl "http://localhost:8001/rag/search?q=wholesaling+restrictions"

# Section 8
curl "http://localhost:8001/rag/search?q=Section+8+voucher"

# Get more results
curl "http://localhost:8001/rag/search?q=DSCR&k=10"

# Get full text
curl "http://localhost:8001/rag/search?q=DSCR&include_text=true"
```

---

## Troubleshooting

### "OPENAI_API_KEY not configured"
Add to `.env`:
```env
OPENAI_API_KEY=sk-...
```

### "Qdrant is not accessible"
```bash
infra\qdrant\run_qdrant.bat
```

### "Chunks file not found"
```bash
venv\Scripts\python.exe -m app.scripts.ingest_bible_cli
```

---

## Re-ingestion

Safe to run multiple times (idempotent):
```bash
venv\Scripts\python.exe -m app.scripts.ingest_embeddings_cli
```

---

## Cost

- **Embeddings:** ~$0.0036 per ingestion (81 chunks)
- **Qdrant:** Free (local Docker)
- **Total:** <1 cent per run

---

## Success Checklist

- [ ] Qdrant running (dashboard accessible)
- [ ] Ingestion completed (81 chunks)
- [ ] `/rag/health` shows 81 points
- [ ] `/rag/search?q=DSCR` returns results
- [ ] Dashboard shows vectors with payloads

✅ **RAG search is working!**

---

For full documentation: `docs/SECTION_10_3_EMBEDDINGS.md`
