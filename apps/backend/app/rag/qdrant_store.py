"""
Qdrant vector store utilities for HMHW Bible RAG
"""
import logging
from typing import Optional

from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
from qdrant_client.http.exceptions import UnexpectedResponse

from app.settings import settings

logger = logging.getLogger(__name__)


def get_qdrant_client() -> QdrantClient:
    """
    Get Qdrant client instance
    
    Returns:
        QdrantClient configured with settings
    """
    client = QdrantClient(url=settings.qdrant_url)
    return client


def qdrant_health_check() -> bool:
    """
    Check if Qdrant is reachable and responsive
    
    Returns:
        True if Qdrant is healthy, False otherwise
    """
    try:
        client = get_qdrant_client()
        # Try to list collections as a health check
        client.get_collections()
        logger.info("Qdrant health check: OK")
        return True
    except Exception as e:
        logger.error(f"Qdrant health check failed: {e}")
        return False


def ensure_collection_exists() -> dict:
    """
    Ensure the Qdrant collection exists with correct configuration
    
    Creates the collection if it doesn't exist.
    Validates vector size if it already exists.
    
    Returns:
        Dict with status info: {"exists": bool, "created": bool, "config": dict}
    
    Raises:
        ValueError: If collection exists but has mismatched vector size
        Exception: For other Qdrant errors
    """
    client = get_qdrant_client()
    collection_name = settings.qdrant_collection
    vector_size = settings.qdrant_vector_size
    
    # Map distance string to Qdrant Distance enum
    distance_map = {
        "Cosine": Distance.COSINE,
        "Euclidean": Distance.EUCLID,
        "Dot": Distance.DOT,
    }
    distance = distance_map.get(settings.qdrant_distance, Distance.COSINE)
    
    try:
        # Check if collection exists
        collections = client.get_collections()
        collection_names = [col.name for col in collections.collections]
        
        if collection_name in collection_names:
            # Collection exists - validate configuration
            logger.info(f"Collection '{collection_name}' already exists")
            
            # Get collection info
            collection_info = client.get_collection(collection_name)
            existing_size = collection_info.config.params.vectors.size
            
            if existing_size != vector_size:
                error_msg = (
                    f"Collection '{collection_name}' exists but has vector size {existing_size}, "
                    f"expected {vector_size}. Please delete the collection or update QDRANT_VECTOR_SIZE."
                )
                logger.error(error_msg)
                raise ValueError(error_msg)
            
            logger.info(f"Collection '{collection_name}' configuration is valid")
            
            return {
                "exists": True,
                "created": False,
                "config": {
                    "name": collection_name,
                    "vector_size": existing_size,
                    "distance": settings.qdrant_distance,
                    "points_count": collection_info.points_count,
                }
            }
        
        else:
            # Collection doesn't exist - create it
            logger.info(f"Creating collection '{collection_name}'...")
            
            client.create_collection(
                collection_name=collection_name,
                vectors_config=VectorParams(
                    size=vector_size,
                    distance=distance
                )
            )
            
            logger.info(
                f"Created collection '{collection_name}' with vector_size={vector_size}, "
                f"distance={settings.qdrant_distance}"
            )
            
            return {
                "exists": True,
                "created": True,
                "config": {
                    "name": collection_name,
                    "vector_size": vector_size,
                    "distance": settings.qdrant_distance,
                    "points_count": 0,
                }
            }
    
    except UnexpectedResponse as e:
        logger.error(f"Qdrant API error: {e}")
        raise Exception(f"Failed to access Qdrant: {e}")
    
    except ValueError as e:
        # Re-raise validation errors
        raise
    
    except Exception as e:
        logger.error(f"Unexpected error ensuring collection: {e}")
        raise


def get_collection_info() -> Optional[dict]:
    """
    Get information about the collection
    
    Returns:
        Dict with collection info, or None if collection doesn't exist
    """
    try:
        client = get_qdrant_client()
        collection_name = settings.qdrant_collection
        
        # Check if exists
        collections = client.get_collections()
        collection_names = [col.name for col in collections.collections]
        
        if collection_name not in collection_names:
            return None
        
        # Get detailed info
        collection_info = client.get_collection(collection_name)
        
        return {
            "name": collection_name,
            "vector_size": collection_info.config.params.vectors.size,
            "distance": collection_info.config.params.vectors.distance.name,
            "points_count": collection_info.points_count,
            "indexed_vectors_count": collection_info.indexed_vectors_count,
        }
    
    except Exception as e:
        logger.error(f"Failed to get collection info: {e}")
        return None


if __name__ == "__main__":
    # Quick test
    logging.basicConfig(level=logging.INFO)
    
    print("Testing Qdrant connection...")
    
    # Health check
    if qdrant_health_check():
        print("✓ Qdrant is healthy")
    else:
        print("✗ Qdrant is not accessible")
        exit(1)
    
    # Ensure collection
    print("\nEnsuring collection exists...")
    result = ensure_collection_exists()
    print(f"✓ Collection status: {result}")
    
    # Get info
    print("\nCollection info:")
    info = get_collection_info()
    if info:
        for key, value in info.items():
            print(f"  {key}: {value}")
    else:
        print("  Collection not found")
