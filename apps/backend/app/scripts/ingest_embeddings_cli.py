"""
CLI script to generate embeddings and upsert to Qdrant

Usage:
    python -m app.scripts.ingest_embeddings_cli
    
    # With options:
    python -m app.scripts.ingest_embeddings_cli --limit 10
    python -m app.scripts.ingest_embeddings_cli --dry-run
    python -m app.scripts.ingest_embeddings_cli --recreate  # DANGER!
"""
import sys
import logging
import argparse
from pathlib import Path

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def main():
    """Main CLI entry point"""
    parser = argparse.ArgumentParser(
        description='Generate embeddings and upsert HMHW Bible chunks to Qdrant'
    )
    parser.add_argument(
        '--limit',
        type=int,
        default=None,
        help='Process only first N chunks (for testing)'
    )
    parser.add_argument(
        '--dry-run',
        action='store_true',
        help='Generate embeddings but skip upsert (dry run)'
    )
    parser.add_argument(
        '--recreate',
        action='store_true',
        help='DANGER: Delete and recreate collection (deletes existing vectors)'
    )
    
    args = parser.parse_args()
    
    try:
        from app.settings import settings
        from app.rag.embed_and_upsert import ingest_bible_embeddings
        from app.rag.qdrant_store import qdrant_health_check
        
        logger.info("=" * 60)
        logger.info("HMHW Bible Embeddings Ingestion CLI")
        logger.info("=" * 60)
        
        # Validate API key
        if not settings.openai_api_key:
            logger.error("OPENAI_API_KEY not configured")
            logger.error("Please set it in .env file")
            return 1
        
        logger.info("✓ OpenAI API key configured")
        
        # Validate chunks file
        if not Path(settings.bible_chunks_path).exists():
            logger.error(f"Chunks file not found: {settings.bible_chunks_path}")
            logger.error("Run ingestion first: python -m app.scripts.ingest_bible_cli")
            return 1
        
        logger.info(f"✓ Chunks file found: {settings.bible_chunks_path}")
        
        # Check Qdrant health
        logger.info(f"Checking Qdrant connection at {settings.qdrant_url}...")
        
        if not qdrant_health_check():
            logger.error("Qdrant is not accessible")
            logger.error("Make sure Qdrant is running:")
            logger.error("  cd f:\\HMHW\\apps\\backend")
            logger.error("  infra\\qdrant\\run_qdrant.bat")
            return 1
        
        logger.info("✓ Qdrant is healthy")
        logger.info("")
        
        # Confirm recreate if requested
        if args.recreate:
            logger.warning("=" * 60)
            logger.warning("WARNING: --recreate will DELETE all existing vectors!")
            logger.warning("=" * 60)
            response = input("Type 'yes' to confirm: ")
            if response.lower() != 'yes':
                logger.info("Aborted")
                return 0
            logger.warning("Proceeding with recreate...")
            logger.info("")
        
        # Show options
        if args.limit:
            logger.info(f"Option: --limit {args.limit}")
        if args.dry_run:
            logger.info("Option: --dry-run (no upsert)")
        if args.recreate:
            logger.info("Option: --recreate (delete existing)")
        
        logger.info("")
        
        # Run ingestion
        stats = ingest_bible_embeddings(
            limit=args.limit,
            dry_run=args.dry_run,
            recreate=args.recreate
        )
        
        # Print summary
        print()
        print("=" * 60)
        print("INGESTION COMPLETE")
        print("=" * 60)
        print(f"Chunks file:   {settings.bible_chunks_path}")
        print(f"Collection:    {settings.qdrant_collection}")
        print(f"Model:         {settings.embedding_model}")
        print()
        print(f"Total chunks:  {stats['total_chunks']}")
        print(f"Embedded:      {stats['embedded']}")
        print(f"Upserted:      {stats['upserted']}")
        print(f"Skipped:       {stats['skipped']}")
        print(f"Duration:      {stats.get('total_duration_sec', stats.get('duration_sec', 0))}s")
        
        if 'collection_points_count' in stats:
            print()
            print(f"Qdrant collection now has: {stats['collection_points_count']} points")
        
        if args.dry_run:
            print()
            print("(Dry run - no vectors were upserted)")
        
        print()
        print("Verify in Qdrant dashboard:")
        print(f"  http://localhost:6333/dashboard")
        print()
        print("Test search:")
        print(f"  curl \"http://localhost:8001/rag/search?q=What+is+DSCR\"")
        print()
        print("=" * 60)
        
        logger.info("Ingestion completed successfully!")
        return 0
        
    except ImportError as e:
        logger.error(f"Missing dependency: {e}")
        logger.error("Install with: pip install openai qdrant-client")
        return 1
        
    except Exception as e:
        logger.error(f"Ingestion failed: {e}", exc_info=True)
        return 1


if __name__ == "__main__":
    sys.exit(main())
