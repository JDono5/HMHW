# Section 10.1: HMHW Bible Ingestion

## Overview

This section implements the ingestion pipeline for the HMHW Method Bible (DOCX) to create RAG-ready chunks stored as JSONL.

## Quick Start

### 1. Install Dependencies

```bash
cd f:\HMHW\apps\backend
venv\Scripts\pip.exe install python-docx
```

### 2. Configure (Optional)

The default configuration uses:
- Input: `F:\HMHW\bible\finalHMHW_Method_Bible_l.docx` (Master version - 162K chars)
- Output: `F:\HMHW\data\`

To customize, set environment variables in `.env`:

```env
BIBLE_DOCX_PATH=F:\path\to\your\bible.docx
BIBLE_OUTPUT_DIR=F:\path\to\output
```

### 3. Run Ingestion

```bash
cd f:\HMHW\apps\backend
venv\Scripts\python.exe -m app.scripts.ingest_bible_cli
```

## Output Files

After successful ingestion, you'll find:

1. **`F:\HMHW\data\bible_extracted.txt`**
   - Full extracted text from the DOCX
   - Cleaned and normalized
   - Useful for debugging and verification

2. **`F:\HMHW\data\bible_chunks.jsonl`**
   - One JSON object per line
   - Each chunk ready for embedding
   - UTF-8 encoded

## Chunk Structure

Each chunk in the JSONL file contains:

```json
{
  "chunk_id": "chunk_a1b2c3d4e5f6g7h8",
  "text": "The actual chunk content here...",
  "section_path": "Terminology > DSCR Loan",
  "source_doc": "finalHMHW_Method_Bible_l.docx",
  "tags": ["dscr", "financing", "terminology"],
  "char_len": 1543,
  "created_at": "2026-02-10T04:00:00.000000Z"
}
```

### Chunk Metadata

- **chunk_id**: Deterministic hash of section_path + text prefix (stable across re-ingestion)
- **text**: The chunk content (1,200-3,600 chars typically)
- **section_path**: Hierarchical path (e.g., "Contracts > Termination Agreement")
- **source_doc**: Original filename
- **tags**: Auto-inferred tags based on content keywords
- **char_len**: Character count
- **created_at**: UTC timestamp of ingestion

## Chunking Algorithm

### Size Targets
- **Minimum**: ~1,200 characters (~300 tokens)
- **Maximum**: ~3,600 characters (~900 tokens)
- **Overlap**: 10-15% between consecutive chunks

### Structure Preservation
- Keeps headings with their content
- Preserves bullet lists
- Maintains numbered steps
- Respects section boundaries

### Smart Breaking
- Prefers to break at heading boundaries
- Maintains context via overlap
- Skips tiny orphan chunks (unless definitions)

## Tag System

Auto-inferred tags based on keywords:

- **Strategies**: `section8`, `fix_flip`, `seller_finance`, `subto`
- **Documents**: `contracts`, `email_template`
- **Analysis**: `rehab`, `arv`, `mao`, `analysis`
- **Process**: `inspection`, `closing`, `submission`, `negotiation`
- **Financial**: `dscr`, `financing`, `rental`
- **Other**: `terminology`, `state_rules`, `marketing`

Each chunk can have up to 10 tags.

## Verification

### Check Output Quality

```bash
# Count chunks
type F:\HMHW\data\bible_chunks.jsonl | find /c /v ""

# View first chunk
type F:\HMHW\data\bible_chunks.jsonl | more

# Check extracted text
type F:\HMHW\data\bible_extracted.txt | more
```

### Validate JSONL Format

```python
import json

with open(r'F:\HMHW\data\bible_chunks.jsonl', 'r', encoding='utf-8') as f:
    for i, line in enumerate(f, 1):
        try:
            chunk = json.loads(line)
            assert 'chunk_id' in chunk
            assert 'text' in chunk
            assert 'tags' in chunk
            print(f"✓ Chunk {i}: {chunk['char_len']} chars, {len(chunk['tags'])} tags")
        except Exception as e:
            print(f"✗ Line {i}: {e}")
```

## Troubleshooting

### Error: "DOCX file not found"
- Check that `F:\HMHW\finalHMHW_Method_Bible_l.docx` exists
- Or set `BIBLE_DOCX_PATH` in `.env` to correct location

### Error: "ModuleNotFoundError: python-docx"
```bash
cd f:\HMHW\apps\backend
venv\Scripts\pip.exe install python-docx
```

### Error: "Permission denied" writing output
- Ensure `F:\HMHW\data\` directory exists or is writable
- Or set `BIBLE_OUTPUT_DIR` to a different location

## Re-Ingestion

To re-ingest (e.g., after Bible updates):

1. Run the CLI script again
2. Output files will be overwritten
3. Chunk IDs remain stable (deterministic hashing)
4. Downstream embeddings can check chunk_id to avoid re-embedding unchanged chunks

## Next Steps (Section 10.2+)

- Generate embeddings for chunks (OpenAI embeddings API)
- Store embeddings in Qdrant vector DB
- Implement RAG search endpoint
- Integrate into chat prompt context
