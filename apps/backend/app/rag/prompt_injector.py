"""
RAG prompt injection logic for chat integration
"""
import logging
from typing import Tuple, List, Optional
import re

from app.models import ChatRequest, Citation
from app.settings import settings
from app.rag.retrieval import retrieve_context

logger = logging.getLogger(__name__)


# Keywords that indicate HMHW/wholesaling intent
RAG_TRIGGER_KEYWORDS = [
    # Wholesaling workflow
    "wholesale", "wholesaling", "assignment", "assign",
    "buyer", "seller", "contract", "offer", "deal",
    
    # HMHW specific
    "hmhw", "buy box", "cartel",
    
    # Deal terms
    "emd", "earnest money", "arv", "after repair value",
    "mao", "maximum allowable", "dom", "days on market",
    "dscr", "debt service",
    
    # Strategies
    "section 8", "section8", "fix flip", "fix and flip",
    "seller financ", "owner financ", "creative financ",
    "subject to", "subto", "sub to",
    
    # Process keywords
    "submit", "underwriting", "lender", "inspection",
    "closing", "title", "escrow", "termination",
    
    # Documents
    "email template", "script", "call script",
    "addendum", "amendment",
    
    # Questions
    "how do i", "how to", "what is", "what's the",
    "when do", "where do", "why do",
    "can i", "should i", "do i need",
    
    # State/legal
    "state law", "legal", "license", "restriction",
    "texas", "florida", "california",
    
    # Analysis
    "calculate", "calculator", "formula", "rehab",
    "cash flow", "rental", "rent", "tenant"
]


def should_use_rag(req: ChatRequest) -> bool:
    """
    Determine if RAG should be used for this request
    
    Uses RAG if:
    - User message contains wholesaling/HMHW keywords
    - A deal is present in context
    - Question words suggest seeking information
    
    Skips if message is pure small talk.
    
    Args:
        req: ChatRequest object
    
    Returns:
        True if RAG should be used
    """
    message_lower = req.message.lower()
    
    # Always use RAG if there's a deal (context is valuable)
    if req.deal:
        logger.info("RAG: Using RAG (deal context present)")
        return True
    
    # Check for RAG trigger keywords
    for keyword in RAG_TRIGGER_KEYWORDS:
        if keyword in message_lower:
            logger.info(f"RAG: Using RAG (keyword match: '{keyword}')")
            return True
    
    # Check for question patterns
    question_patterns = [
        r'\bhow\s+(do|can|should|to)\b',
        r'\bwhat\s+(is|are|does|do)\b',
        r'\bwhen\s+(do|should|can|is)\b',
        r'\bwhere\s+(do|should|can|is)\b',
        r'\bwhy\s+(do|should|is)\b',
        r'\bcan\s+i\b',
        r'\bshould\s+i\b',
        r'\bdo\s+i\s+need\b',
    ]
    
    for pattern in question_patterns:
        if re.search(pattern, message_lower):
            # Question detected, but check if it's substantive
            # Skip very short questions (likely small talk)
            if len(req.message.split()) > 3:
                logger.info(f"RAG: Using RAG (question pattern: {pattern})")
                return True
    
    # Skip for common small talk phrases
    small_talk = [
        "hello", "hi there", "hey", "thanks", "thank you",
        "ok", "okay", "got it", "sounds good", "great",
        "yes", "no", "sure"
    ]
    
    # If message is just small talk, skip RAG
    if message_lower.strip() in small_talk:
        logger.info("RAG: Skipping RAG (small talk detected)")
        return False
    
    # Default: use RAG for safety (better to have context)
    # Only very short messages (<3 words) skip
    if len(req.message.split()) < 3:
        logger.info("RAG: Skipping RAG (message too short)")
        return False
    
    logger.info("RAG: Using RAG (default - safety)")
    return True


def build_rag_context(
    query: str,
    max_chunks: int = None,
    max_chars: int = None,
    intent: Optional[str] = None,
    boost_tags: Optional[List[str]] = None
) -> Tuple[str, List[Citation]]:
    """
    Build RAG context string and citations from retrieved chunks
    
    Args:
        query: Search query
        max_chunks: Maximum chunks to retrieve (default from settings)
        max_chars: Maximum total characters (default from settings)
        intent: Optional route intent for boosting
        boost_tags: Optional list of tags to boost in retrieval
    
    Returns:
        Tuple of (formatted_context_string, list_of_citations)
    """
    max_chunks = max_chunks or settings.rag_top_k
    max_chars = max_chars or settings.rag_max_context_chars
    
    logger.info(f"RAG: Building context (max_chunks={max_chunks}, max_chars={max_chars}, intent={intent})")
    
    # Enhance query with boost tags
    enhanced_query = query
    if boost_tags:
        # Add tags to query to boost relevance
        tag_text = " ".join(boost_tags[:3])  # Use top 3 tags
        enhanced_query = f"{query} {tag_text}"
        logger.info(f"RAG: Enhanced query with tags: {tag_text}")
    
    try:
        # Retrieve relevant chunks
        chunks = retrieve_context(
            query=enhanced_query,
            top_k=max_chunks,
            min_score=settings.rag_score_threshold
        )
        
        if not chunks:
            logger.info("RAG: No relevant chunks found")
            return "", []
        
        logger.info(f"RAG: Retrieved {len(chunks)} chunks")
        
        # Build citations list
        citations = [
            Citation(
                chunk_id=chunk['chunk_id'],
                section_path=chunk.get('section_path'),
                score=chunk.get('score')
            )
            for chunk in chunks
        ]
        
        # Build formatted context
        context_lines = [
            "=== HMHW METHOD BIBLE SOURCES ===",
            "",
            "The following are verified HMHW workflow references. Use these as your primary authority for HMHW-specific guidance.",
            ""
        ]
        
        total_chars = sum(len(line) for line in context_lines)
        included_count = 0
        
        for i, chunk in enumerate(chunks, 1):
            # Format chunk with source header
            chunk_text = chunk['text']
            section_path = chunk.get('section_path', 'Unknown Section')
            chunk_id = chunk['chunk_id']
            score = chunk.get('score', 0)
            
            chunk_block = (
                f"\n[SOURCE {i}: {section_path}]\n"
                f"(chunk_id: {chunk_id}, relevance: {score:.2f})\n"
                f"{chunk_text}\n"
            )
            
            # Check if adding this chunk would exceed limit
            if total_chars + len(chunk_block) > max_chars:
                logger.info(
                    f"RAG: Reached char limit at {included_count} chunks "
                    f"({total_chars}/{max_chars} chars)"
                )
                break
            
            context_lines.append(chunk_block)
            total_chars += len(chunk_block)
            included_count += 1
        
        context_lines.append("\n=== END SOURCES ===\n")
        
        context = "\n".join(context_lines)
        
        logger.info(
            f"RAG: Built context with {included_count}/{len(chunks)} chunks, "
            f"{len(context)} chars"
        )
        
        return context, citations[:included_count]
        
    except Exception as e:
        logger.error(f"RAG: Failed to build context: {e}")
        # Return empty on error (graceful degradation)
        return "", []


def format_rag_instruction() -> str:
    """
    Get the system instruction for using RAG sources
    
    Returns:
        Instruction text to add to system prompt
    """
    return """
IMPORTANT: HMHW Method Bible Sources

When SOURCES are provided above:
1. Use them as your PRIMARY AUTHORITY for HMHW workflow, deal structure, email templates, scripts, and state-specific rules.
2. If answering from sources, you may reference them naturally (e.g., "According to the HMHW workflow..." or "The Method Bible specifies...").
3. If information is NOT in the sources:
   - You may provide general real estate knowledge, but clarify it's not HMHW-specific
   - For state laws/licensing: recommend verifying with local attorney/broker
   - For HMHW processes not in sources: acknowledge uncertainty
4. Do NOT invent HMHW-specific rules, email templates, or workflow steps not present in sources.
5. Remain concise and practical. The user trusts you to be accurate about HMHW methods.
"""


if __name__ == "__main__":
    # Quick test
    logging.basicConfig(level=logging.INFO)
    
    from app.models import ChatRequest
    
    print("Testing should_use_rag():")
    print()
    
    test_cases = [
        ("What is EMD?", True),
        ("How do I calculate MAO?", True),
        ("Write me an offer email", True),
        ("What's the weather?", False),
        ("Thanks!", False),
        ("Tell me about Section 8", True),
        ("ok", False),
    ]
    
    for message, expected in test_cases:
        req = ChatRequest(message=message)
        result = should_use_rag(req)
        status = "✓" if result == expected else "✗"
        print(f"{status} '{message}' -> {result} (expected {expected})")
