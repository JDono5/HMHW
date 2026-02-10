"""
Embedding generation and Qdrant upsert for HMHW Bible chunks
"""
import json
import logging
import time
import uuid
from typing import List, Dict, Any
from pathlib import Path

from openai import OpenAI
from qdrant_client.models import PointStruct

from app.settings import settings
from app.rag.qdrant_store import get_qdrant_client, ensure_collection_exists

logger = logging.getLogger(__name__)


def chunk_id_to_uuid(chunk_id: str) -> str:
    """
    Convert chunk_id string to deterministic UUID string
    
    Uses UUID5 with a namespace to create stable UUIDs from chunk_id strings.
    This ensures the same chunk_id always produces the same UUID.
    
    Args:
        chunk_id: Chunk ID string (e.g., "chunk_abc123")
    
    Returns:
        UUID string
    """
    # Use DNS namespace as base (could use any consistent namespace)
    namespace = uuid.NAMESPACE_DNS
    return str(uuid.uuid5(namespace, chunk_id))


def load_chunks(path: str) -> List[Dict[str, Any]]:
    """
    Load Bible chunks from JSONL file
    
    Args:
        path: Path to JSONL file
    
    Returns:
        List of chunk dictionaries
    
    Raises:
        FileNotFoundError: If file doesn't exist
    """
    if not Path(path).exists():
        raise FileNotFoundError(f"Chunks file not found: {path}")
    
    chunks = []
    skipped = 0
    
    logger.info(f"Loading chunks from: {path}")
    
    with open(path, 'r', encoding='utf-8') as f:
        for line_num, line in enumerate(f, 1):
            line = line.strip()
            if not line:
                continue
            
            try:
                chunk = json.loads(line)
                
                # Validate required fields
                required = ['chunk_id', 'text', 'section_path']
                missing = [field for field in required if field not in chunk]
                
                if missing:
                    logger.warning(
                        f"Line {line_num}: missing fields {missing}, skipping"
                    )
                    skipped += 1
                    continue
                
                chunks.append(chunk)
                
            except json.JSONDecodeError as e:
                logger.warning(f"Line {line_num}: invalid JSON, skipping: {e}")
                skipped += 1
                continue
    
    logger.info(f"Loaded {len(chunks)} chunks ({skipped} skipped)")
    
    return chunks


def embed_texts(
    texts: List[str],
    model: str = None,
    api_key: str = None,
    batch_size: int = 64
) -> List[List[float]]:
    """
    Generate embeddings for texts using OpenAI Embeddings API
    
    Args:
        texts: List of text strings to embed
        model: Embedding model name (default from settings)
        api_key: OpenAI API key (default from settings)
        batch_size: Number of texts per batch request
    
    Returns:
        List of embedding vectors (one per text)
    
    Raises:
        Exception: If embeddings API fails after retries
    """
    if not texts:
        return []
    
    model = model or settings.embedding_model
    api_key = api_key or settings.openai_api_key
    
    if not api_key:
        raise ValueError("OpenAI API key not configured")
    
    client = OpenAI(api_key=api_key)
    
    all_embeddings = []
    total = len(texts)
    
    logger.info(f"Generating embeddings for {total} texts using {model}")
    logger.info(f"Batch size: {batch_size}")
    
    # Process in batches
    for i in range(0, total, batch_size):
        batch = texts[i:i + batch_size]
        batch_num = (i // batch_size) + 1
        total_batches = (total + batch_size - 1) // batch_size
        
        logger.info(f"Processing batch {batch_num}/{total_batches} ({len(batch)} texts)")
        
        # Retry logic for rate limits
        max_retries = 3
        for attempt in range(max_retries):
            try:
                response = client.embeddings.create(
                    model=model,
                    input=batch
                )
                
                # Extract embeddings in order
                batch_embeddings = [item.embedding for item in response.data]
                all_embeddings.extend(batch_embeddings)
                
                logger.info(
                    f"  ✓ Batch {batch_num} complete "
                    f"({len(all_embeddings)}/{total} total)"
                )
                
                break  # Success, exit retry loop
                
            except Exception as e:
                error_msg = str(e)
                
                # Check for rate limit (429)
                if '429' in error_msg or 'rate_limit' in error_msg.lower():
                    if attempt < max_retries - 1:
                        wait_time = (2 ** attempt) * 2  # 2, 4, 8 seconds
                        logger.warning(
                            f"  Rate limit hit, waiting {wait_time}s "
                            f"(attempt {attempt + 1}/{max_retries})"
                        )
                        time.sleep(wait_time)
                        continue
                
                # Other error or max retries exceeded
                logger.error(f"  ✗ Batch {batch_num} failed: {e}")
                raise Exception(
                    f"Failed to embed batch {batch_num}/{total_batches}: {e}"
                )
        
        # Small delay between successful batches to avoid rate limits
        if i + batch_size < total:
            time.sleep(0.5)
    
    logger.info(f"✓ Generated {len(all_embeddings)} embeddings")
    
    return all_embeddings


def upsert_chunks(
    chunks: List[Dict[str, Any]],
    embeddings: List[List[float]],
    collection_name: str = None
) -> Dict[str, Any]:
    """
    Upsert chunks with embeddings into Qdrant
    
    Note: Qdrant requires point IDs to be UUIDs or unsigned integers.
    We convert chunk_id strings to deterministic UUIDs using UUID5.
    The original chunk_id is preserved in the payload.
    
    Args:
        chunks: List of chunk dictionaries
        embeddings: List of embedding vectors (must match chunks length)
        collection_name: Qdrant collection name (default from settings)
    
    Returns:
        Statistics dictionary
    
    Raises:
        ValueError: If chunks and embeddings length mismatch
    """
    if len(chunks) != len(embeddings):
        raise ValueError(
            f"Chunks ({len(chunks)}) and embeddings ({len(embeddings)}) "
            f"length mismatch"
        )
    
    collection_name = collection_name or settings.qdrant_collection
    
    logger.info(f"Upserting {len(chunks)} points to collection '{collection_name}'")
    
    start_time = time.time()
    
    # Ensure collection exists
    logger.info("Ensuring collection exists...")
    ensure_collection_exists()
    
    # Prepare points
    points = []
    for chunk, embedding in zip(chunks, embeddings):
        # Convert chunk_id to UUID (Qdrant requires UUID or unsigned int)
        point_id = chunk_id_to_uuid(chunk['chunk_id'])
        
        # Prepare payload (metadata)
        payload = {
            'chunk_id': chunk['chunk_id'],  # Keep original chunk_id in payload
            'section_path': chunk['section_path'],
            'tags': chunk.get('tags', []),
            'char_len': chunk.get('char_len', len(chunk['text'])),
            'source_doc': chunk.get('source_doc', ''),
            'created_at': chunk.get('created_at', ''),
            'text': chunk['text'],  # Store full text in payload
        }
        
        point = PointStruct(
            id=point_id,
            vector=embedding,
            payload=payload
        )
        
        points.append(point)
    
    # Upsert to Qdrant
    client = get_qdrant_client()
    
    logger.info(f"Upserting {len(points)} points...")
    
    # Upsert in batches for better performance
    batch_size = 100
    for i in range(0, len(points), batch_size):
        batch = points[i:i + batch_size]
        batch_num = (i // batch_size) + 1
        total_batches = (len(points) + batch_size - 1) // batch_size
        
        logger.info(f"  Upserting batch {batch_num}/{total_batches}")
        
        client.upsert(
            collection_name=collection_name,
            points=batch
        )
    
    duration = time.time() - start_time
    
    logger.info(f"✓ Upserted {len(points)} points in {duration:.2f}s")
    
    # Get collection info for stats
    from app.rag.qdrant_store import get_collection_info
    collection_info = get_collection_info()
    
    stats = {
        'total_chunks': len(chunks),
        'embedded': len(embeddings),
        'upserted': len(points),
        'skipped': 0,
        'duration_sec': round(duration, 2),
        'collection_points_count': collection_info.get('points_count', 0) if collection_info else 0,
    }
    
    return stats


def ingest_bible_embeddings(
    limit: int = None,
    dry_run: bool = False,
    recreate: bool = False
) -> Dict[str, Any]:
    """
    Full ingestion pipeline: load chunks, embed, upsert
    
    Args:
        limit: Only process first N chunks (for testing)
        dry_run: Don't upsert, just count
        recreate: Delete and recreate collection (DANGER)
    
    Returns:
        Statistics dictionary
    """
    logger.info("=" * 60)
    logger.info("HMHW Bible Embeddings Ingestion")
    logger.info("=" * 60)
    
    start_time = time.time()
    
    # Validate API key
    if not settings.openai_api_key:
        raise ValueError("OPENAI_API_KEY not configured")
    
    # Recreate collection if requested
    if recreate:
        logger.warning("RECREATE flag set - deleting existing collection!")
        client = get_qdrant_client()
        try:
            client.delete_collection(settings.qdrant_collection)
            logger.info(f"✓ Deleted collection '{settings.qdrant_collection}'")
        except Exception as e:
            logger.info(f"Collection didn't exist or couldn't delete: {e}")
        
        # Recreate will happen in ensure_collection_exists
    
    # Load chunks
    chunks = load_chunks(settings.bible_chunks_path)
    
    if limit:
        logger.info(f"LIMIT: Processing only first {limit} chunks")
        chunks = chunks[:limit]
    
    if not chunks:
        logger.error("No chunks to process")
        return {
            'total_chunks': 0,
            'embedded': 0,
            'upserted': 0,
            'skipped': 0,
            'duration_sec': 0,
        }
    
    # Extract texts
    texts = [chunk['text'] for chunk in chunks]
    
    # Generate embeddings
    embeddings = embed_texts(texts)
    
    if dry_run:
        logger.info("DRY RUN: Skipping upsert")
        duration = time.time() - start_time
        return {
            'total_chunks': len(chunks),
            'embedded': len(embeddings),
            'upserted': 0,
            'skipped': 0,
            'duration_sec': round(duration, 2),
            'dry_run': True,
        }
    
    # Upsert to Qdrant
    stats = upsert_chunks(chunks, embeddings)
    
    total_duration = time.time() - start_time
    stats['total_duration_sec'] = round(total_duration, 2)
    
    return stats


if __name__ == "__main__":
    # Quick test
    logging.basicConfig(level=logging.INFO)
    
    try:
        stats = ingest_bible_embeddings(limit=5)
        
        print()
        print("=" * 60)
        print("INGESTION COMPLETE")
        print("=" * 60)
        print(f"Total chunks:  {stats['total_chunks']}")
        print(f"Embedded:      {stats['embedded']}")
        print(f"Upserted:      {stats['upserted']}")
        print(f"Duration:      {stats['total_duration_sec']}s")
        print(f"Collection:    {stats.get('collection_points_count', 0)} total points")
        print("=" * 60)
        
    except Exception as e:
        logger.error(f"Ingestion failed: {e}", exc_info=True)
        exit(1)
