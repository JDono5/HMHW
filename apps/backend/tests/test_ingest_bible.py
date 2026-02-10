"""
Tests for Bible ingestion module

Run with:
    pytest tests/test_ingest_bible.py
    
Or:
    python -m pytest tests/test_ingest_bible.py
"""
import json
import tempfile
import os
from pathlib import Path

import pytest


def test_chunk_structure():
    """Test that chunk objects have required fields"""
    from app.rag.ingest_bible import BibleChunk
    
    chunk = BibleChunk(
        chunk_id="test_123",
        text="This is test content",
        section_path="Test > Section",
        source_doc="test.docx",
        tags=["test", "example"],
        char_len=20,
        created_at="2026-02-10T00:00:00Z"
    )
    
    chunk_dict = chunk.to_dict()
    
    # Verify required fields
    assert "chunk_id" in chunk_dict
    assert "text" in chunk_dict
    assert "section_path" in chunk_dict
    assert "source_doc" in chunk_dict
    assert "tags" in chunk_dict
    assert isinstance(chunk_dict["tags"], list)
    assert "char_len" in chunk_dict
    assert "created_at" in chunk_dict
    
    # Verify values
    assert chunk_dict["chunk_id"] == "test_123"
    assert chunk_dict["char_len"] == 20
    assert len(chunk_dict["tags"]) == 2


def test_tag_inference():
    """Test that tags are inferred from text content"""
    from app.rag.ingest_bible import infer_tags
    
    # Test DSCR detection
    text1 = "DSCR loans are great for investors. The debt service coverage ratio matters."
    tags1 = infer_tags(text1, "Financing")
    assert "dscr" in tags1
    assert "financing" in tags1
    
    # Test Section 8 detection
    text2 = "Section 8 voucher programs help with rental income."
    tags2 = infer_tags(text2, "Strategies")
    assert "section8" in tags2
    assert "rental" in tags2
    
    # Test contract detection
    text3 = "The termination agreement contract has specific clauses."
    tags3 = infer_tags(text3, "Contracts > Termination")
    assert "contracts" in tags3


def test_chunk_id_deterministic():
    """Test that chunk IDs are deterministic"""
    from app.rag.ingest_bible import generate_chunk_id
    
    section_path = "Test > Section"
    text = "This is consistent test text for chunk ID generation"
    
    # Generate ID twice
    id1 = generate_chunk_id(section_path, text)
    id2 = generate_chunk_id(section_path, text)
    
    # Should be identical
    assert id1 == id2
    assert id1.startswith("chunk_")
    assert len(id1) == len("chunk_") + 16  # chunk_ + 16 hex chars
    
    # Different text should produce different ID
    id3 = generate_chunk_id(section_path, "Different text")
    assert id3 != id1


def test_document_block():
    """Test DocumentBlock structure"""
    from app.rag.ingest_bible import DocumentBlock
    
    # Heading block
    heading = DocumentBlock(text="Chapter 1", is_heading=True, level=1)
    assert heading.is_heading
    assert heading.level == 1
    assert heading.heading_text == "Chapter 1"
    
    # Content block
    content = DocumentBlock(text="This is content", is_heading=False)
    assert not content.is_heading
    assert content.level == 0


def test_jsonl_parseable():
    """Test that generated JSONL can be parsed"""
    # This test requires the actual Bible DOCX, so we'll skip if not available
    from app.settings import settings
    
    if not Path(settings.bible_docx_path).exists():
        pytest.skip(f"Bible DOCX not found at {settings.bible_docx_path}")
    
    from app.rag.ingest_bible import ingest_bible
    
    # Use temp directory for test output
    with tempfile.TemporaryDirectory() as tmpdir:
        stats = ingest_bible(
            docx_path=settings.bible_docx_path,
            output_dir=tmpdir
        )
        
        # Verify stats
        assert stats["total_chunks"] > 0
        assert stats["extracted_chars"] > 0
        
        # Verify JSONL file exists and is valid
        jsonl_path = os.path.join(tmpdir, "bible_chunks.jsonl")
        assert os.path.exists(jsonl_path)
        
        # Parse each line
        with open(jsonl_path, 'r', encoding='utf-8') as f:
            for i, line in enumerate(f, 1):
                chunk = json.loads(line)  # Should not raise
                
                # Verify structure
                assert "chunk_id" in chunk
                assert "text" in chunk
                assert "section_path" in chunk
                assert "tags" in chunk
                assert isinstance(chunk["tags"], list)
                assert "char_len" in chunk
                assert "created_at" in chunk
                assert "source_doc" in chunk
                
                # Verify reasonable values
                assert len(chunk["text"]) > 0
                assert chunk["char_len"] == len(chunk["text"])
                assert chunk["chunk_id"].startswith("chunk_")
        
        # Should have at least one chunk
        assert i > 0


if __name__ == "__main__":
    # Run tests with pytest
    pytest.main([__file__, "-v"])
