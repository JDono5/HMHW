"""
HMHW Method Bible ingestion module
Extracts text from DOCX, chunks intelligently, and outputs JSONL for RAG
"""
import os
import json
import hashlib
import re
from datetime import datetime
from typing import List, Dict, Any, Optional
from pathlib import Path
import logging

logger = logging.getLogger(__name__)


class BibleChunk:
    """Represents a single chunk of the Bible document"""
    
    def __init__(
        self,
        chunk_id: str,
        text: str,
        section_path: str,
        source_doc: str,
        tags: List[str],
        char_len: int,
        created_at: str
    ):
        self.chunk_id = chunk_id
        self.text = text
        self.section_path = section_path
        self.source_doc = source_doc
        self.tags = tags
        self.char_len = char_len
        self.created_at = created_at
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "chunk_id": self.chunk_id,
            "text": self.text,
            "section_path": self.section_path,
            "source_doc": self.source_doc,
            "tags": self.tags,
            "char_len": self.char_len,
            "created_at": self.created_at,
        }


class DocumentBlock:
    """Represents a structural block (heading or content)"""
    
    def __init__(
        self,
        text: str,
        is_heading: bool = False,
        level: int = 0,
        heading_text: Optional[str] = None
    ):
        self.text = text
        self.is_heading = is_heading
        self.level = level  # Heading level (1=H1, 2=H2, etc.)
        self.heading_text = heading_text or text if is_heading else None


def extract_text_from_docx(docx_path: str) -> tuple[str, List[DocumentBlock]]:
    """
    Extract text from DOCX preserving structure
    
    Returns:
        - full_text: Complete extracted text
        - blocks: List of DocumentBlock objects with structure
    """
    try:
        from docx import Document
    except ImportError:
        raise ImportError(
            "python-docx is required. Install with: pip install python-docx"
        )
    
    logger.info(f"Reading DOCX from: {docx_path}")
    doc = Document(docx_path)
    
    full_text_lines = []
    blocks = []
    
    for para in doc.paragraphs:
        text = para.text.strip()
        
        # Skip empty paragraphs
        if not text:
            continue
        
        # Detect heading by style name
        style_name = para.style.name if para.style else ""
        is_heading = False
        level = 0
        
        if "Heading" in style_name:
            is_heading = True
            # Extract level from "Heading 1", "Heading 2", etc.
            match = re.search(r'Heading (\d+)', style_name)
            if match:
                level = int(match.group(1))
            else:
                level = 1
        
        # Heuristic: detect all-caps or bold as potential heading
        if not is_heading and len(text) > 0:
            # Check if mostly uppercase (heuristic for section headers)
            upper_ratio = sum(1 for c in text if c.isupper()) / len(text)
            if upper_ratio > 0.7 and len(text) < 100:
                is_heading = True
                level = 2  # Treat as H2
        
        # Normalize bullet points
        normalized_text = text
        if text.startswith('•') or text.startswith('○') or text.startswith('-'):
            normalized_text = '- ' + text[1:].strip()
        elif re.match(r'^\d+[\.\)]\s', text):
            # Numbered list - keep as is
            pass
        
        # Add to full text
        full_text_lines.append(normalized_text)
        
        # Create block
        block = DocumentBlock(
            text=normalized_text,
            is_heading=is_heading,
            level=level
        )
        blocks.append(block)
    
    full_text = '\n'.join(full_text_lines)
    
    logger.info(f"Extracted {len(blocks)} blocks, {len(full_text)} chars")
    
    return full_text, blocks


def infer_tags(text: str, section_path: str) -> List[str]:
    """
    Infer tags based on keywords in text and section path
    """
    tags = set()
    
    # Convert to lowercase for matching
    text_lower = text.lower()
    section_lower = section_path.lower()
    combined = text_lower + " " + section_lower
    
    # Define tag keywords
    tag_patterns = {
        'section8': ['section 8', 'section8', 'voucher', 'pha', 'housing authority'],
        'fix_flip': ['fix and flip', 'fix & flip', 'rehab and sell', 'arv'],
        'seller_finance': ['seller financ', 'owner financ', 'creative financ'],
        'subto': ['subject to', 'sub to', 'subto', 'existing mortgage'],
        'contracts': ['contract', 'agreement', 'addendum', 'amendment'],
        'email_template': ['email', 'template', 'subject line', 'draft'],
        'rehab': ['rehab', 'renovation', 'repair', 'cosmetic', 'scope of work'],
        'arv': ['arv', 'after repair value', 'as-is value'],
        'mao': ['mao', 'maximum allowable offer'],
        'dscr': ['dscr', 'debt service coverage'],
        'terminology': ['terminology', 'definition', 'glossary', 'means'],
        'state_rules': ['state law', 'state-specific', 'texas', 'florida', 'california'],
        'submission': ['submit', 'submission', 'underwriting', 'lender'],
        'negotiation': ['negotiat', 'offer', 'counter', 'leverage'],
        'inspection': ['inspection', 'due diligence', 'property condition'],
        'closing': ['closing', 'settlement', 'title', 'escrow'],
        'marketing': ['market', 'listing', 'mls', 'zillow'],
        'financing': ['loan', 'lender', 'financing', 'mortgage'],
        'rental': ['rent', 'tenant', 'lease', 'property management'],
        'analysis': ['analysis', 'calculator', 'cash flow', 'roi'],
    }
    
    for tag, patterns in tag_patterns.items():
        for pattern in patterns:
            if pattern in combined:
                tags.add(tag)
                break
    
    # Limit to reasonable number of tags
    return sorted(list(tags))[:10]


def generate_chunk_id(section_path: str, text_prefix: str) -> str:
    """
    Generate deterministic chunk ID based on section path and text prefix
    """
    # Use first 200 chars of text for uniqueness
    prefix = text_prefix[:200]
    content = f"{section_path}|{prefix}"
    hash_obj = hashlib.sha256(content.encode('utf-8'))
    return f"chunk_{hash_obj.hexdigest()[:16]}"


def chunk_blocks(
    blocks: List[DocumentBlock],
    target_min_chars: int = 1200,
    target_max_chars: int = 3600,
    overlap_ratio: float = 0.12
) -> List[Dict[str, Any]]:
    """
    Chunk document blocks intelligently with overlap
    
    Args:
        blocks: List of DocumentBlock objects
        target_min_chars: Minimum chunk size
        target_max_chars: Maximum chunk size
        overlap_ratio: Overlap ratio (0.12 = 12%)
    
    Returns:
        List of chunk dictionaries
    """
    chunks = []
    
    # Track heading hierarchy for section_path
    heading_stack: List[tuple[int, str]] = []
    
    i = 0
    while i < len(blocks):
        chunk_blocks_list = []
        chunk_chars = 0
        chunk_section_path = " > ".join(h[1] for h in heading_stack) or "Introduction"
        
        # Start chunk at current position
        start_idx = i
        
        # Accumulate blocks until we hit target size
        while i < len(blocks) and chunk_chars < target_max_chars:
            block = blocks[i]
            
            # Update heading stack if this is a heading
            if block.is_heading:
                # Pop headings at same or higher level
                while heading_stack and heading_stack[-1][0] >= block.level:
                    heading_stack.pop()
                
                # Push new heading
                heading_stack.append((block.level, block.text))
                
                # Update section path for this chunk
                chunk_section_path = " > ".join(h[1] for h in heading_stack)
            
            # Add block to chunk
            chunk_blocks_list.append(block.text)
            chunk_chars += len(block.text) + 1  # +1 for newline
            
            i += 1
            
            # If we have enough content and hit a heading, this is a good break point
            if chunk_chars >= target_min_chars and i < len(blocks) and blocks[i].is_heading:
                break
        
        # Create chunk if we have content
        if chunk_blocks_list:
            chunk_text = '\n'.join(chunk_blocks_list).strip()
            
            # Skip tiny chunks unless they're standalone definitions
            if len(chunk_text) < 300 and not any(
                keyword in chunk_text.lower() 
                for keyword in ['definition:', 'means:', 'refers to']
            ):
                if i >= len(blocks):
                    # Last chunk - include it anyway
                    pass
                else:
                    # Skip and continue
                    continue
            
            # Infer tags
            tags = infer_tags(chunk_text, chunk_section_path)
            
            # Generate deterministic ID
            chunk_id = generate_chunk_id(chunk_section_path, chunk_text)
            
            chunk_data = {
                "chunk_id": chunk_id,
                "text": chunk_text,
                "section_path": chunk_section_path,
                "tags": tags,
                "char_len": len(chunk_text),
            }
            
            chunks.append(chunk_data)
            
            logger.debug(
                f"Created chunk {len(chunks)}: {chunk_section_path[:50]}... "
                f"({len(chunk_text)} chars, {len(tags)} tags)"
            )
        
        # Apply overlap by backing up
        if i < len(blocks):
            overlap_chars = int(chunk_chars * overlap_ratio)
            
            # Back up to include some previous content
            backup_idx = max(start_idx, i - 3)  # At most 3 blocks back
            backup_chars = 0
            
            while backup_idx < i and backup_chars < overlap_chars:
                backup_chars += len(blocks[backup_idx].text)
                backup_idx += 1
            
            # Reset i to create overlap
            i = max(start_idx + 1, i - 2)  # Ensure we make progress
    
    logger.info(f"Created {len(chunks)} chunks")
    
    return chunks


def ingest_bible(docx_path: str, output_dir: str) -> Dict[str, Any]:
    """
    Main ingestion function
    
    Args:
        docx_path: Path to input DOCX file
        output_dir: Directory for output files
    
    Returns:
        Statistics dictionary
    """
    logger.info("=" * 60)
    logger.info("HMHW Bible Ingestion Starting")
    logger.info("=" * 60)
    
    # Validate input
    if not os.path.exists(docx_path):
        raise FileNotFoundError(f"DOCX file not found: {docx_path}")
    
    # Create output directory
    os.makedirs(output_dir, exist_ok=True)
    logger.info(f"Output directory: {output_dir}")
    
    # Extract text
    full_text, blocks = extract_text_from_docx(docx_path)
    
    # Write extracted text
    extracted_txt_path = os.path.join(output_dir, "bible_extracted.txt")
    with open(extracted_txt_path, 'w', encoding='utf-8') as f:
        f.write(full_text)
    logger.info(f"Wrote extracted text: {extracted_txt_path}")
    
    # Create chunks
    chunks = chunk_blocks(blocks)
    
    # Add source_doc and created_at to all chunks
    source_doc = os.path.basename(docx_path)
    created_at = datetime.utcnow().isoformat() + "Z"
    
    for chunk in chunks:
        chunk["source_doc"] = source_doc
        chunk["created_at"] = created_at
    
    # Write JSONL
    jsonl_path = os.path.join(output_dir, "bible_chunks.jsonl")
    with open(jsonl_path, 'w', encoding='utf-8') as f:
        for chunk in chunks:
            f.write(json.dumps(chunk, ensure_ascii=False) + '\n')
    
    logger.info(f"Wrote {len(chunks)} chunks to: {jsonl_path}")
    
    # Compute tag statistics
    tag_counts: Dict[str, int] = {}
    for chunk in chunks:
        for tag in chunk["tags"]:
            tag_counts[tag] = tag_counts.get(tag, 0) + 1
    
    # Sort tags by frequency
    top_tags = sorted(tag_counts.items(), key=lambda x: x[1], reverse=True)[:15]
    
    # Statistics
    stats = {
        "docx_path": docx_path,
        "extracted_chars": len(full_text),
        "extracted_blocks": len(blocks),
        "total_chunks": len(chunks),
        "avg_chunk_chars": sum(c["char_len"] for c in chunks) // len(chunks) if chunks else 0,
        "min_chunk_chars": min(c["char_len"] for c in chunks) if chunks else 0,
        "max_chunk_chars": max(c["char_len"] for c in chunks) if chunks else 0,
        "unique_tags": len(tag_counts),
        "top_tags": top_tags,
        "output_txt": extracted_txt_path,
        "output_jsonl": jsonl_path,
    }
    
    return stats


def print_stats(stats: Dict[str, Any]):
    """Pretty print ingestion statistics"""
    print()
    print("=" * 60)
    print("HMHW BIBLE INGESTION COMPLETE")
    print("=" * 60)
    print()
    print(f"Input:  {stats['docx_path']}")
    print(f"Extracted: {stats['extracted_chars']:,} characters")
    print(f"           {stats['extracted_blocks']:,} blocks")
    print()
    print(f"Chunks:    {stats['total_chunks']:,} total")
    print(f"           {stats['min_chunk_chars']:,} - {stats['max_chunk_chars']:,} chars (min-max)")
    print(f"           {stats['avg_chunk_chars']:,} chars (average)")
    print()
    print(f"Tags:      {stats['unique_tags']} unique tags")
    print()
    print("Top 15 Tags:")
    for tag, count in stats['top_tags']:
        print(f"  {tag:.<30} {count:>3} chunks")
    print()
    print("Output Files:")
    print(f"  Text:  {stats['output_txt']}")
    print(f"  JSONL: {stats['output_jsonl']}")
    print()
    print("=" * 60)
    print()


if __name__ == "__main__":
    # For testing
    logging.basicConfig(level=logging.INFO)
    
    from app.settings import settings
    
    stats = ingest_bible(
        docx_path=settings.bible_docx_path,
        output_dir=settings.bible_output_dir
    )
    
    print_stats(stats)
