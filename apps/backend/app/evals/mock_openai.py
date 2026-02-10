"""
Mock OpenAI client for deterministic eval testing
"""
import json
import logging
from typing import Optional

logger = logging.getLogger(__name__)


def generate_mock_chat_response(
    system_prompt: str,
    user_prompt: str,
    model: str,
    api_key: str
) -> dict:
    """
    Generate a deterministic mock chat response
    
    Args:
        system_prompt: System instructions
        user_prompt: User's message/query
        model: OpenAI model (ignored)
        api_key: API key (ignored)
        
    Returns:
        Dict with mock JSON response
    """
    logger.info(f"Mock OpenAI call: {len(user_prompt)} chars")
    
    # Detect training mode
    is_training = "Training Scenario:" in user_prompt or "DUAL-MODE training" in system_prompt
    
    # Detect if RAG sources are present
    has_sources = "[SOURCE" in user_prompt or "SOURCES:" in system_prompt
    
    # Generate realistic response based on context
    # Extract key concepts from query
    message_lower = user_prompt.lower()
    
    # Default response with realistic content
    if "dscr" in message_lower:
        assistant_msg = "DSCR (Debt Service Coverage Ratio) is calculated as monthly rent × 0.75 ÷ PITI. Target DSCR ≥ 1.25 for most lenders. For properties $70k+, DSCR financing is typically available."
    elif "section 8" in message_lower or "section8" in message_lower:
        assistant_msg = "Section 8 voucher rent limits are determined by ZIP code and number of bedrooms. Baths don't affect rent limits. Use section8rent.com to verify rent for your area."
    elif "mao" in message_lower:
        assistant_msg = "MAO (Maximum Allowable Offer) = ARV × 0.70 − Rehab Costs − Assignment Fee. Always round rehab up to the nearest tier."
    elif "arv" in message_lower:
        assistant_msg = "ARV (After Repair Value) is the estimated value after repairs are complete. Use recent comps within 0.5 miles from the last 3-6 months with similar beds/baths."
    elif "emd" in message_lower or "earnest money" in message_lower:
        assistant_msg = "EMD (Earnest Money Deposit) is typically $1,500, due 1 business day after the inspection period ends. Remember: business days, not calendar days."
    elif "inspection" in message_lower:
        assistant_msg = "Inspection period should be 10 business days (not calendar days). EMD is due 1 business day after inspection period ends."
    elif "seller financ" in message_lower or "owner financ" in message_lower:
        assistant_msg = "Seller financing involves monthly payments to the seller with a balloon payment after 5-10 years. Typical down payment is 10-20%, amortized over 30 years at 0-3% interest."
    elif "subject to" in message_lower or "sub2" in message_lower or "subto" in message_lower:
        assistant_msg = "Subject-to means taking over existing mortgage payments without formal assumption. The deed transfers to buyer but loan stays in seller's name. The due-on-sale clause exists but is rarely enforced if payments are made on time."
    elif "rent check" in message_lower:
        assistant_msg = "Run rent check using section8rent.com or similar. Enter the ZIP code and number of beds. Remember: beds matter, baths don't for Section 8 rent limits."
    elif "baths" in message_lower and ("section" in message_lower or "rent" in message_lower):
        assistant_msg = "Baths don't matter for Section 8 rent limits. Only ZIP code and beds affect the rent amount. Square footage is secondary."
    elif "threshold" in message_lower and "dscr" in message_lower:
        assistant_msg = "The DSCR financing threshold is typically $70,000. Properties above $70k usually qualify for DSCR loans, while properties below may require cash."
    else:
        assistant_msg = "Mock response for evaluation testing. This should contain relevant HMHW terminology and concepts."
    
    response = {
        "assistantMessage": assistant_msg,
        "mode": "trainer" if is_training else "coach",
        "nextActions": [
            {
                "id": "mock_action_1",
                "label": "Mock Next Step",
                "intent": "none",
                "priority": "MED",
                "payload": None
            }
        ],
        "dealPatch": None,
        "warnings": []
    }
    
    # Add training scorecard if training mode
    if is_training:
        # Check if grading was requested
        if "grade me" in user_prompt.lower() or "end drill" in user_prompt.lower():
            response["training"] = {
                "score": 75,
                "strengths": [
                    "Mock strength 1",
                    "Mock strength 2"
                ],
                "misses": [
                    "Mock miss 1"
                ],
                "better_lines": [
                    "Mock better line 1"
                ],
                "next_drill": "Mock next drill suggestion"
            }
        else:
            # Roleplay response
            response["assistantMessage"] = "Mock roleplay response - testing scenario"
    
    # Add mock citations if sources present
    if has_sources:
        response["citations"] = [
            {
                "chunk_id": "mock_chunk_1",
                "section_path": "Mock Section > Subsection",
                "score": 0.85
            }
        ]
    else:
        response["citations"] = []
    
    return response


def generate_mock_vision_response(
    system_prompt: str,
    user_prompt: str,
    images: list[dict],
    model: str,
    api_key: str
) -> dict:
    """
    Generate a deterministic mock vision response
    
    Args:
        system_prompt: System instructions
        user_prompt: User's message/query
        images: List of image data
        model: OpenAI model (ignored)
        api_key: API key (ignored)
        
    Returns:
        Dict with mock JSON response
    """
    logger.info(f"Mock Vision call: {len(images)} images")
    
    return {
        "rehabBucket": "LIGHT",
        "flags": [
            {
                "category": "Kitchen",
                "severity": "MED",
                "confidence": "HIGH",
                "evidence": "Mock evidence for testing",
                "imageIndex": 0
            }
        ],
        "warnings": []
    }


# Export mock functions
__all__ = ['generate_mock_chat_response', 'generate_mock_vision_response']
