"""
Bible manifest for drift detection

Tracks chunk count and hash to detect when Bible content changes
"""
import json
import hashlib
from pathlib import Path
from datetime import datetime, timezone
from typing import Dict, List, Optional
import logging

logger = logging.getLogger(__name__)


def compute_chunk_ids_hash(chunk_ids: List[str]) -> str:
    """
    Compute SHA256 hash of sorted chunk IDs
    
    Args:
        chunk_ids: List of chunk IDs
    
    Returns:
        Hex digest of SHA256 hash
    """
    # Sort for determinism
    sorted_ids = sorted(chunk_ids)
    # Join and hash
    ids_string = "\n".join(sorted_ids)
    return hashlib.sha256(ids_string.encode('utf-8')).hexdigest()


def load_chunks_from_jsonl(chunks_path: Path) -> List[Dict]:
    """
    Load chunks from JSONL file
    
    Args:
        chunks_path: Path to bible_chunks.jsonl
    
    Returns:
        List of chunk dictionaries
    """
    chunks = []
    
    if not chunks_path.exists():
        logger.warning(f"Chunks file not found: {chunks_path}")
        return chunks
    
    with open(chunks_path, 'r', encoding='utf-8') as f:
        for line_num, line in enumerate(f, 1):
            line = line.strip()
            if not line:
                continue
            
            try:
                chunk = json.loads(line)
                chunks.append(chunk)
            except json.JSONDecodeError as e:
                logger.warning(f"Invalid JSON at line {line_num}: {e}")
                continue
    
    return chunks


def write_bible_manifest(
    chunks_path: Path,
    manifest_path: Path,
    source_doc: str = "HMHW Method Bible"
) -> Dict:
    """
    Write Bible manifest for drift detection
    
    Args:
        chunks_path: Path to bible_chunks.jsonl
        manifest_path: Path to output manifest (e.g., bible_manifest.json)
        source_doc: Source document name
    
    Returns:
        Manifest dictionary
    """
    try:
        # Load chunks
        chunks = load_chunks_from_jsonl(chunks_path)
        
        if not chunks:
            logger.warning("No chunks loaded - creating empty manifest")
            manifest = {
                "source_doc": source_doc,
                "chunk_count": 0,
                "chunk_ids_hash": "",
                "chunk_ids_sample": [],
                "created_at": datetime.now(timezone.utc).isoformat(),
                "error": "No chunks found"
            }
        else:
            # Extract chunk IDs
            chunk_ids = [c.get('chunk_id', '') for c in chunks if c.get('chunk_id')]
            
            # Compute hash
            ids_hash = compute_chunk_ids_hash(chunk_ids)
            
            # Sample up to 10 IDs
            sample = sorted(chunk_ids)[:10]
            
            manifest = {
                "source_doc": source_doc,
                "chunk_count": len(chunk_ids),
                "chunk_ids_hash": ids_hash,
                "chunk_ids_sample": sample,
                "created_at": datetime.utcnow().isoformat() + "Z"
            }
        
        # Write manifest
        manifest_path.parent.mkdir(parents=True, exist_ok=True)
        with open(manifest_path, 'w', encoding='utf-8') as f:
            json.dump(manifest, f, indent=2)
        
        logger.info(f"Wrote manifest: {manifest_path}")
        return manifest
        
    except Exception as e:
        logger.error(f"Failed to write manifest: {e}")
        raise


def read_manifest(manifest_path: Path) -> Optional[Dict]:
    """
    Read Bible manifest
    
    Args:
        manifest_path: Path to manifest JSON
    
    Returns:
        Manifest dictionary or None if not found
    """
    if not manifest_path.exists():
        return None
    
    try:
        with open(manifest_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Failed to read manifest: {e}")
        return None


def compare_manifests(current: Dict, previous: Optional[Dict]) -> Dict:
    """
    Compare current and previous manifests
    
    Args:
        current: Current manifest
        previous: Previous manifest (or None)
    
    Returns:
        Comparison result dict with 'changed', 'message', etc.
    """
    if previous is None:
        return {
            "changed": False,
            "message": "No previous manifest found - first run",
            "current_count": current.get('chunk_count', 0),
            "current_hash": current.get('chunk_ids_hash', '')
        }
    
    current_count = current.get('chunk_count', 0)
    previous_count = previous.get('chunk_count', 0)
    current_hash = current.get('chunk_ids_hash', '')
    previous_hash = previous.get('chunk_ids_hash', '')
    
    if current_hash != previous_hash:
        count_change = current_count - previous_count
        return {
            "changed": True,
            "message": f"Bible content changed! Chunk count: {previous_count} → {current_count} ({count_change:+d})",
            "current_count": current_count,
            "previous_count": previous_count,
            "current_hash": current_hash,
            "previous_hash": previous_hash
        }
    else:
        return {
            "changed": False,
            "message": f"Bible content unchanged (chunk_count={current_count}, hash={current_hash[:8]}...)",
            "current_count": current_count,
            "current_hash": current_hash
        }


if __name__ == "__main__":
    # Quick test
    from app.settings import settings
    
    chunks_path = Path(settings.bible_chunks_path)
    manifest_path = Path(settings.bible_output_dir) / "bible_manifest.json"
    
    print(f"Chunks: {chunks_path}")
    print(f"Manifest: {manifest_path}")
    
    if chunks_path.exists():
        manifest = write_bible_manifest(chunks_path, manifest_path)
        print(f"Wrote manifest: {json.dumps(manifest, indent=2)}")
    else:
        print(f"Chunks file not found: {chunks_path}")
