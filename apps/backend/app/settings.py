"""
Settings module - loads configuration from environment variables
"""
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()


class Settings:
    """Application settings loaded from environment variables"""
    
    def __init__(self):
        # OpenAI Configuration
        self.openai_api_key = os.getenv("OPENAI_API_KEY")
        self.openai_model = os.getenv("OPENAI_MODEL", "gpt-4o")
        
        # Development
        self.dev_mode = os.getenv("DEV_MODE", "true").lower() == "true"
        
        # CORS
        self.allowed_origins = os.getenv("ALLOWED_ORIGINS", "*")
        
        # RAG / Bible Ingestion
        self.bible_docx_path = os.getenv(
            "BIBLE_DOCX_PATH", 
            r"F:\HMHW\bible\finalHMHW_Method_Bible_l.docx"
        )
        self.bible_output_dir = os.getenv("BIBLE_OUTPUT_DIR", r"F:\HMHW\data")
        
        # Qdrant Vector Database
        self.qdrant_url = os.getenv("QDRANT_URL", "http://localhost:6333")
        self.qdrant_collection = os.getenv("QDRANT_COLLECTION", "hmhw_bible_chunks")
        self.qdrant_vector_size = int(os.getenv("QDRANT_VECTOR_SIZE", "1536"))
        self.qdrant_distance = os.getenv("QDRANT_DISTANCE", "Cosine")
        
        # RAG / Embeddings
        self.embedding_model = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
        self.bible_chunks_path = os.getenv(
            "BIBLE_CHUNKS_PATH",
            r"F:\HMHW\data\bible_chunks.jsonl"
        )
        self.rag_top_k = int(os.getenv("RAG_TOP_K", "6"))
        self.rag_score_threshold = float(os.getenv("RAG_SCORE_THRESHOLD", "0.25"))
        self.rag_max_context_chars = int(os.getenv("RAG_MAX_CONTEXT_CHARS", "12000"))


# Global settings instance
settings = Settings()
