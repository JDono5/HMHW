"""
CLI script to ingest HMHW Method Bible and create RAG chunks

Usage:
    python -m app.scripts.ingest_bible_cli
    
Or from backend directory:
    venv\Scripts\python.exe -m app.scripts.ingest_bible_cli
"""
import sys
import logging
from pathlib import Path

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def main():
    """Main CLI entry point"""
    try:
        from app.settings import settings
        from app.rag.ingest_bible import ingest_bible, print_stats
        
        logger.info("Starting HMHW Bible ingestion...")
        
        # Check if DOCX exists
        if not Path(settings.bible_docx_path).exists():
            logger.error(f"DOCX file not found: {settings.bible_docx_path}")
            logger.error("Please set BIBLE_DOCX_PATH environment variable or place file at default location")
            sys.exit(1)
        
        # Run ingestion
        stats = ingest_bible(
            docx_path=settings.bible_docx_path,
            output_dir=settings.bible_output_dir
        )
        
        # Print results
        print_stats(stats)
        
        # Write Bible manifest for drift detection
        try:
            from app.rag.bible_manifest import write_bible_manifest
            
            chunks_path = Path(settings.bible_output_dir) / "bible_chunks.jsonl"
            manifest_path = Path(settings.bible_output_dir) / "bible_manifest.json"
            
            if chunks_path.exists():
                logger.info("Writing Bible manifest for drift detection...")
                manifest = write_bible_manifest(chunks_path, manifest_path)
                logger.info(f"Manifest: {manifest['chunk_count']} chunks, hash={manifest['chunk_ids_hash'][:16]}...")
            else:
                logger.warning(f"Chunks file not found, skipping manifest: {chunks_path}")
        
        except Exception as e:
            logger.warning(f"Failed to write manifest (non-fatal): {e}")
        
        # Success
        logger.info("Ingestion completed successfully!")
        return 0
        
    except ImportError as e:
        logger.error(f"Missing dependency: {e}")
        logger.error("Install with: pip install python-docx")
        return 1
        
    except Exception as e:
        logger.error(f"Ingestion failed: {e}", exc_info=True)
        return 1


if __name__ == "__main__":
    sys.exit(main())
