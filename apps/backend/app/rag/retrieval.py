"""
RAG retrieval helper for chat integration
"""
import logging
from typing import List, Dict, Any, Optional

from openai import OpenAI

from app.settings import settings
from app.rag.qdrant_store import get_qdrant_client

logger = logging.getLogger(__name__)


def embed_query(query: str, model: str = None, api_key: str = None) -> List[float]:
    """
    Generate embedding for a single query string
    
    Args:
        query: Query text
        model: Embedding model (default from settings)
        api_key: OpenAI API key (default from settings)
    
    Returns:
        Embedding vector
    """
    model = model or settings.embedding_model
    api_key = api_key or settings.openai_api_key
    
    if not api_key:
        raise ValueError("OpenAI API key not configured")
    
    client = OpenAI(api_key=api_key)
    
    response = client.embeddings.create(
        model=model,
        input=[query]
    )
    
    return response.data[0].embedding


def retrieve_context(
    query: str,
    top_k: Optional[int] = None,
    min_score: Optional[float] = None,
    collection_name: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    Retrieve relevant Bible chunks for a query
    
    Args:
        query: Search query text
        top_k: Number of results (default from settings)
        min_score: Minimum similarity score (default from settings)
        collection_name: Qdrant collection (default from settings)
    
    Returns:
        List of matching chunks with metadata:
        [
            {
                "chunk_id": "...",
                "score": 0.73,
                "section_path": "...",
                "tags": [...],
                "text": "...",
                "char_len": 1234,
                "source_doc": "..."
            }
        ]
    """
    top_k = top_k or settings.rag_top_k
    min_score = min_score if min_score is not None else settings.rag_score_threshold
    collection_name = collection_name or settings.qdrant_collection
    
    logger.info(f"Retrieving context for query: {query[:50]}...")
    logger.info(f"  top_k={top_k}, min_score={min_score}")
    
    try:
        # Generate query embedding
        query_vector = embed_query(query)
        
        # Search Qdrant
        client = get_qdrant_client()
        
        search_results = client.search(
            collection_name=collection_name,
            query_vector=query_vector,
            limit=top_k,
            score_threshold=min_score
        )
        
        # Format results
        results = []
        for hit in search_results:
            result = {
                "chunk_id": hit.payload.get("chunk_id", ""),
                "score": hit.score,
                "section_path": hit.payload.get("section_path", ""),
                "tags": hit.payload.get("tags", []),
                "text": hit.payload.get("text", ""),
                "char_len": hit.payload.get("char_len", 0),
                "source_doc": hit.payload.get("source_doc", ""),
            }
            results.append(result)
        
        logger.info(f"✓ Retrieved {len(results)} chunks (scores: {[r['score'] for r in results[:3]]}...)")
        
        return results
    
    except Exception as e:
        logger.error(f"Retrieval failed: {e}")
        # Return empty list on error (graceful degradation)
        return []


def format_context_for_prompt(
    chunks: List[Dict[str, Any]],
    max_chars: Optional[int] = None
) -> str:
    """
    Format retrieved chunks into a context string for LLM prompt
    
    Args:
        chunks: List of chunk dictionaries from retrieve_context
        max_chars: Maximum total characters (default from settings)
    
    Returns:
        Formatted context string
    """
    max_chars = max_chars or settings.rag_max_context_chars
    
    if not chunks:
        return ""
    
    lines = ["=== RELEVANT HMHW METHOD BIBLE CONTEXT ===\n"]
    
    total_chars = len(lines[0])
    included_chunks = 0
    
    for i, chunk in enumerate(chunks, 1):
        # Format chunk
        chunk_text = (
            f"[Source {i}: {chunk['section_path']} (score: {chunk['score']:.2f})]\n"
            f"{chunk['text']}\n"
        )
        
        # Check if adding this would exceed limit
        if total_chars + len(chunk_text) > max_chars:
            logger.info(f"Context limit reached at {included_chunks} chunks ({total_chars} chars)")
            break
        
        lines.append(chunk_text)
        total_chars += len(chunk_text)
        included_chunks += 1
    
    lines.append("\n=== END CONTEXT ===\n")
    
    context = "\n".join(lines)
    
    logger.info(
        f"Formatted context: {included_chunks}/{len(chunks)} chunks, "
        f"{len(context)} chars"
    )
    
    return context


if __name__ == "__main__":
    # Quick test
    logging.basicConfig(level=logging.INFO)
    
    print("Testing RAG retrieval...")
    print()
    
    query = "What is DSCR and how do I calculate it?"
    
    results = retrieve_context(query, top_k=3)
    
    print(f"Query: {query}")
    print(f"Found {len(results)} results:")
    print()
    
    for i, result in enumerate(results, 1):
        print(f"{i}. Score: {result['score']:.3f}")
        print(f"   Section: {result['section_path']}")
        print(f"   Tags: {', '.join(result['tags'][:5])}")
        print(f"   Preview: {result['text'][:150]}...")
        print()
    
    # Test formatting
    print("=" * 60)
    print("Formatted context:")
    print("=" * 60)
    context = format_context_for_prompt(results, max_chars=2000)
    print(context)
