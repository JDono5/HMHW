# Section 10.2: Qdrant Vector Database Setup

## Overview

This section sets up Qdrant as a local vector database for HMHW Bible embeddings using Docker, with persistent storage on F:\ drive.

## Prerequisites

### Install Docker Desktop

1. Download Docker Desktop for Windows from: https://www.docker.com/products/docker-desktop/
2. Run the installer
3. Start Docker Desktop
4. Verify installation:
   ```bash
   docker --version
   docker compose version
   ```

## Quick Start

### 1. Install Python Dependencies

```bash
cd f:\HMHW\apps\backend
venv\Scripts\pip.exe install qdrant-client
```

### 2. Start Qdrant

```bash
cd f:\HMHW\apps\backend\infra\qdrant
run_qdrant.bat
```

This will:
- Create `F:\HMHW\data\qdrant` directory if missing
- Start Qdrant container in background
- Map ports 6333 (REST) and 6334 (gRPC)
- Persist data to F:\ drive

Expected output:
```
============================================================
HMHW Qdrant Vector Database - Starting
============================================================

Starting Qdrant container...
[+] Running 2/2
 ✔ Network qdrant_hmhw_network  Created
 ✔ Container hmhw_qdrant        Started

============================================================
Qdrant started successfully!
============================================================

REST API:      http://localhost:6333
Web Dashboard: http://localhost:6333/dashboard
gRPC API:      localhost:6334

Data persisted to: F:\HMHW\data\qdrant
```

### 3. Verify Qdrant is Running

**Browser Check:**
```
http://localhost:6333/dashboard
```

**Command Line:**
```bash
curl http://localhost:6333/
```

Expected response:
```json
{
  "title": "qdrant - vector search engine",
  "version": "1.x.x"
}
```

**Check Collections:**
```bash
curl http://localhost:6333/collections
```

### 4. Check Backend Integration

Start the backend (if not already running):
```bash
cd f:\HMHW\apps\backend
.\run_dev.bat
```

Test RAG health endpoint:
```bash
curl http://localhost:8001/rag/health
```

Expected response:
```json
{
  "qdrant_ok": true,
  "qdrant_url": "http://localhost:6333",
  "collection_name": "hmhw_bible_chunks",
  "collection_exists": false
}
```

### 5. Create Collection

Run the test script:
```bash
cd f:\HMHW\apps\backend
venv\Scripts\python.exe -m app.rag.qdrant_store
```

This will:
- Verify Qdrant connection
- Create the `hmhw_bible_chunks` collection if missing
- Print collection info

Expected output:
```
Testing Qdrant connection...
✓ Qdrant is healthy

Ensuring collection exists...
✓ Collection status: {'exists': True, 'created': True, 'config': {...}}

Collection info:
  name: hmhw_bible_chunks
  vector_size: 1536
  distance: COSINE
  points_count: 0
```

Now check `/rag/health` again:
```bash
curl http://localhost:8001/rag/health
```

Should show `collection_exists: true` with details.

## Stopping Qdrant

```bash
cd f:\HMHW\apps\backend\infra\qdrant
stop_qdrant.bat
```

Data is preserved in `F:\HMHW\data\qdrant` and will be available when you restart.

## Configuration

All settings can be customized in `.env`:

```env
# Qdrant REST API URL
QDRANT_URL=http://localhost:6333

# Collection name for Bible chunks
QDRANT_COLLECTION=hmhw_bible_chunks

# Vector size (must match embedding model)
# 1536 for OpenAI text-embedding-3-small
QDRANT_VECTOR_SIZE=1536

# Distance metric
# Options: Cosine, Euclidean, Dot
QDRANT_DISTANCE=Cosine
```

## File Structure

```
apps/backend/
├── infra/
│   └── qdrant/
│       ├── docker-compose.yml      # Qdrant container config
│       ├── run_qdrant.bat          # Start script
│       └── stop_qdrant.bat         # Stop script
├── app/
│   ├── rag/
│   │   ├── ingest_bible.py         # (Section 10.1)
│   │   └── qdrant_store.py         # Qdrant utilities (NEW)
│   ├── settings.py                 # (Updated with Qdrant config)
│   └── main.py                     # (Added /rag/health endpoint)
└── docs/
    └── SECTION_10_2_QDRANT.md      # This file
```

## Qdrant Utilities API

### `get_qdrant_client() -> QdrantClient`
Returns a configured Qdrant client instance.

### `qdrant_health_check() -> bool`
Checks if Qdrant is reachable. Returns `True` if healthy.

### `ensure_collection_exists() -> dict`
Creates the collection if missing, validates if exists.

Returns:
```python
{
  "exists": True,
  "created": True/False,
  "config": {
    "name": "hmhw_bible_chunks",
    "vector_size": 1536,
    "distance": "Cosine",
    "points_count": 0
  }
}
```

Raises:
- `ValueError` if collection exists with mismatched vector size
- `Exception` for other Qdrant errors

### `get_collection_info() -> dict | None`
Returns collection details or `None` if doesn't exist.

## Data Persistence

- **Location**: `F:\HMHW\data\qdrant`
- **Survives**: Container restarts, system reboots, Docker Desktop restarts
- **Backup**: Copy the entire `F:\HMHW\data\qdrant` folder

To reset (delete all vectors):
```bash
# Stop Qdrant
stop_qdrant.bat

# Delete data
rmdir /s /q F:\HMHW\data\qdrant

# Start again (will recreate empty)
run_qdrant.bat
```

## Troubleshooting

### Error: "Docker daemon is not running"

**Fix**: Start Docker Desktop from Windows Start menu.

### Error: "Port 6333 already in use"

**Fix**: Another Qdrant instance is running. Stop it:
```bash
docker ps
docker stop hmhw_qdrant
# Or use stop_qdrant.bat
```

### Error: "Collection exists but has vector size X, expected 1536"

**Fix**: Delete the collection and recreate:
```bash
curl -X DELETE http://localhost:6333/collections/hmhw_bible_chunks

# Then run ensure_collection_exists again
venv\Scripts\python.exe -m app.rag.qdrant_store
```

### Error: "Permission denied" on F:\HMHW\data\qdrant

**Fix**: Ensure the directory exists and is writable:
```bash
mkdir F:\HMHW\data\qdrant
```

### Qdrant container won't start

**Check logs**:
```bash
docker logs hmhw_qdrant
```

**Restart container**:
```bash
cd f:\HMHW\apps\backend\infra\qdrant
stop_qdrant.bat
run_qdrant.bat
```

## Useful Docker Commands

```bash
# Check running containers
docker ps

# Check Qdrant logs
docker logs hmhw_qdrant

# Follow logs live
docker logs -f hmhw_qdrant

# Restart Qdrant
docker restart hmhw_qdrant

# Remove container completely (data preserved)
docker rm -f hmhw_qdrant

# Check disk usage
docker system df
```

## Qdrant Web Dashboard

Access at: http://localhost:6333/dashboard

Features:
- View collections
- Browse points/vectors
- Run search queries
- Monitor performance
- Inspect schema

## API Endpoints

### Main Service Endpoints

- **GET** `/health` - Backend health check
- **GET** `/rag/health` - RAG system health (Qdrant + collection status)
- **POST** `/chat` - Chat with AI (existing)
- **POST** `/vision` - Vision analysis (existing)

### Qdrant Direct API

- **GET** `http://localhost:6333/` - Qdrant info
- **GET** `http://localhost:6333/collections` - List collections
- **GET** `http://localhost:6333/collections/{name}` - Collection details
- **POST** `http://localhost:6333/collections/{name}/points/search` - Vector search

Full Qdrant API docs: https://qdrant.tech/documentation/interfaces/

## Next Steps (Section 10.3+)

1. **Generate embeddings** for the 81 Bible chunks
2. **Upsert vectors** into Qdrant collection
3. **Implement search** endpoint for semantic retrieval
4. **Integrate RAG** into /chat prompt context

## Notes

- Collection is empty until embeddings are generated (Section 10.3)
- Vector size (1536) matches OpenAI `text-embedding-3-small` model
- Cosine distance is optimal for normalized embeddings
- Qdrant can handle millions of vectors efficiently
- No authentication is configured (localhost only)

## Success Criteria

✅ Qdrant running in Docker on localhost:6333
✅ Data persists to F:\HMHW\data\qdrant
✅ Container survives restart/reboot
✅ Backend can connect to Qdrant
✅ Collection can be created/validated
✅ GET /rag/health returns qdrant_ok: true
