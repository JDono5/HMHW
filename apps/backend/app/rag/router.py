"""
Intent routing for HMHW Coach - determines workflow/topic from message
"""
from enum import Enum
from typing import Optional
import re


class RouteIntent(str, Enum):
    """Intent categories for routing RAG and skills"""
    SECTION8_DSCR = "section8_dscr"
    FIX_AND_FLIP = "fix_and_flip"
    CREATIVE_SELLER_FINANCE = "creative_seller_finance"
    CREATIVE_SUBJECT_TO = "creative_subject_to"
    CONTRACTS_FORMS = "contracts_forms"
    NEGOTIATION = "negotiation"
    DISPO_SUBMISSION = "dispo_submission"
    GENERAL_GLOSSARY = "general_glossary"
    TOOLING_EXTENSION_HELP = "tooling_extension_help"
    SMALL_TALK = "small_talk"


# Intent keyword mappings
INTENT_KEYWORDS = {
    RouteIntent.SECTION8_DSCR: [
        "section 8", "section8", "voucher", "pha", "housing authority",
        "dscr", "debt service", "rental", "rent", "tenant",
        "buy box", "buybox", "beds", "bedroom", "zip code",
        "submission", "submit", "underwriting", "lender"
    ],
    RouteIntent.FIX_AND_FLIP: [
        "fix and flip", "fix & flip", "fix flip", "rehab",
        "arv", "after repair value", "as-is",
        "mao", "maximum allowable", "comps", "comparable",
        "scope of work", "renovation", "cosmetic", "heavy"
    ],
    RouteIntent.CREATIVE_SELLER_FINANCE: [
        "seller financ", "owner financ", "creative financ",
        "balloon", "amortization", "down payment",
        "monthly payment", "interest rate", "term",
        "seller carry", "owner carry", "private money"
    ],
    RouteIntent.CREATIVE_SUBJECT_TO: [
        "subject to", "sub to", "subto", "sub-to",
        "existing mortgage", "takeover", "deed transfer",
        "due on sale", "dos", "trust", "llc",
        "mortgage takeover", "assume"
    ],
    RouteIntent.CONTRACTS_FORMS: [
        "contract", "psa", "purchase and sale",
        "addendum", "amendment", "loi", "letter of intent",
        "termination", "cancellation", "contingency",
        "emd", "earnest money", "escrow", "title",
        "termination agreement", "termination clause"  # More specific
    ],
    RouteIntent.NEGOTIATION: [
        "negotiat", "objection", "push back", "counter",
        "agent call", "call script", "phone call",
        "leverage", "concession", "compromise",
        "closing costs", "inspection period", "timeline"
    ],
    RouteIntent.DISPO_SUBMISSION: [
        "submit", "submission", "pipeline", "underwriting",
        "lender", "bbc", "buy box cartel",
        "accepted", "approved", "declined", "review",
        "skywatch", "propwire", "checkmate",
        "underwriter", "underwrit"  # Add more underwriting variants
    ],
    RouteIntent.TOOLING_EXTENSION_HELP: [
        "extension", "chrome", "capture", "zillow",
        "how do i use", "tutorial", "guide",
        "button", "panel", "dashboard", "settings",
        "install", "reload", "refresh"
    ],
    RouteIntent.GENERAL_GLOSSARY: [
        "what is", "define", "definition",
        "meaning of", "terminology",
        "glossary", "acronym", "abbreviation"
    ],
}


def route_intent(message: str, deal: Optional[dict] = None) -> RouteIntent:
    """
    Determine the user's intent from their message and deal context
    
    Uses deterministic keyword matching + deal stage analysis.
    No LLM calls - fast and predictable.
    
    Args:
        message: User's message
        deal: Optional deal context
    
    Returns:
        RouteIntent enum value
    """
    message_lower = message.lower().strip()
    
    # Check for small talk first (highest priority)
    # But ONLY if it's an exact match or truly trivial
    small_talk_phrases = [
        "thanks", "thank you", "thx", "ty",
        "ok", "okay", "k", "got it", "cool",
        "yes", "yeah", "yep", "yup", "sure",
        "no", "nope", "nah",
        "hello", "hi", "hey", "sup",
        "bye", "goodbye", "see you", "later",
        "lol", "haha", "lmao",
    ]
    
    if message_lower in small_talk_phrases:
        # Pure acknowledgement (exact match only)
        return RouteIntent.SMALL_TALK
    
    # Count keyword matches for each intent
    intent_scores = {intent: 0 for intent in RouteIntent}
    
    for intent, keywords in INTENT_KEYWORDS.items():
        for keyword in keywords:
            if keyword in message_lower:
                intent_scores[intent] += 1
    
    # Get top scoring intent
    max_score = max(intent_scores.values())
    
    if max_score == 0:
        # No keyword matches - use deal stage heuristic if available
        # Check deal stage FIRST (highest priority for context)
        if deal:
            stage = deal.get('stage', '').upper()
            beds = deal.get('beds')
            zip_code = deal.get('zip')
            
            # If analyzing and missing beds/zip -> likely Section 8
            if stage in ['SOURCING', 'NUMBERS'] and (not beds or not zip_code):
                return RouteIntent.SECTION8_DSCR
            
            # If in offer/contract stage -> contracts
            if stage in ['OFFER_DRAFT', 'OFFER_SENT', 'UNDER_CONTRACT']:
                return RouteIntent.CONTRACTS_FORMS
            
            # If in submission/dispo -> submission
            if stage in ['SUBMIT', 'DISPO']:
                return RouteIntent.DISPO_SUBMISSION
        
        # Check for definition/glossary questions
        # These should route to GENERAL_GLOSSARY even if short
        definition_patterns = ['what is', 'define', 'meaning of', 'what does']
        if any(pattern in message_lower for pattern in definition_patterns):
            return RouteIntent.GENERAL_GLOSSARY
        
        # Default to general glossary for other question words (if no deal context)
        if any(q in message_lower for q in ['what', 'how', 'when', 'where', 'why', 'who']):
            return RouteIntent.GENERAL_GLOSSARY
        
        # Final fallback
        return RouteIntent.SMALL_TALK
    
    # Return highest scoring intent
    top_intents = [intent for intent, score in intent_scores.items() if score == max_score]
    
    # If tie, use priority order
    priority_order = [
        RouteIntent.CREATIVE_SUBJECT_TO,  # Most specific
        RouteIntent.CREATIVE_SELLER_FINANCE,
        RouteIntent.FIX_AND_FLIP,
        RouteIntent.SECTION8_DSCR,
        RouteIntent.CONTRACTS_FORMS,
        RouteIntent.NEGOTIATION,
        RouteIntent.DISPO_SUBMISSION,
        RouteIntent.TOOLING_EXTENSION_HELP,
        RouteIntent.GENERAL_GLOSSARY,
    ]
    
    for intent in priority_order:
        if intent in top_intents:
            return intent
    
    return top_intents[0]


def get_intent_tags(intent: RouteIntent) -> list[str]:
    """
    Get relevant tags for boosting RAG retrieval based on intent
    
    Args:
        intent: RouteIntent enum
    
    Returns:
        List of tag strings to boost in retrieval
    """
    tag_mapping = {
        RouteIntent.SECTION8_DSCR: [
            "section8", "dscr", "rental", "financing",
            "submission", "analysis"
        ],
        RouteIntent.FIX_AND_FLIP: [
            "fix_flip", "arv", "rehab", "mao",
            "analysis", "inspection"
        ],
        RouteIntent.CREATIVE_SELLER_FINANCE: [
            "seller_finance", "financing", "negotiation",
            "contracts", "analysis"
        ],
        RouteIntent.CREATIVE_SUBJECT_TO: [
            "subto", "financing", "contracts",
            "negotiation", "state_rules"
        ],
        RouteIntent.CONTRACTS_FORMS: [
            "contracts", "email_template",
            "state_rules", "closing"
        ],
        RouteIntent.NEGOTIATION: [
            "negotiation", "email_template",
            "contracts", "analysis"
        ],
        RouteIntent.DISPO_SUBMISSION: [
            "submission", "financing", "contracts",
            "email_template"
        ],
        RouteIntent.GENERAL_GLOSSARY: [
            "terminology", "analysis"
        ],
        RouteIntent.TOOLING_EXTENSION_HELP: [],
        RouteIntent.SMALL_TALK: [],
    }
    
    return tag_mapping.get(intent, [])


def get_intent_description(intent: RouteIntent) -> str:
    """Get human-readable description of intent"""
    descriptions = {
        RouteIntent.SECTION8_DSCR: "Section 8 / DSCR Rental Analysis",
        RouteIntent.FIX_AND_FLIP: "Fix & Flip / ARV Analysis",
        RouteIntent.CREATIVE_SELLER_FINANCE: "Seller Financing / Owner Finance",
        RouteIntent.CREATIVE_SUBJECT_TO: "Subject-To Deal Structure",
        RouteIntent.CONTRACTS_FORMS: "Contracts & Legal Documents",
        RouteIntent.NEGOTIATION: "Negotiation & Agent Calls",
        RouteIntent.DISPO_SUBMISSION: "Deal Submission & Disposition",
        RouteIntent.GENERAL_GLOSSARY: "General Terminology",
        RouteIntent.TOOLING_EXTENSION_HELP: "Extension Usage Help",
        RouteIntent.SMALL_TALK: "Small Talk / Acknowledgement",
    }
    return descriptions.get(intent, "Unknown")


if __name__ == "__main__":
    # Quick test
    test_cases = [
        ("How do I calculate MAO?", None, RouteIntent.FIX_AND_FLIP),
        ("What is DSCR and how does it work?", None, RouteIntent.SECTION8_DSCR),
        ("Tell me about seller financing", None, RouteIntent.CREATIVE_SELLER_FINANCE),
        ("How do subject to deals work?", None, RouteIntent.CREATIVE_SUBJECT_TO),
        ("What addendum should I use?", None, RouteIntent.CONTRACTS_FORMS),
        ("How do I handle objections?", None, RouteIntent.NEGOTIATION),
        ("How do I submit to BBC?", None, RouteIntent.DISPO_SUBMISSION),
        ("What is EMD?", None, RouteIntent.GENERAL_GLOSSARY),
        ("How do I capture a listing?", None, RouteIntent.TOOLING_EXTENSION_HELP),
        ("thanks", None, RouteIntent.SMALL_TALK),
        ("ok", None, RouteIntent.SMALL_TALK),
    ]
    
    print("Testing Intent Router:")
    print("=" * 60)
    
    for message, deal, expected in test_cases:
        result = route_intent(message, deal)
        status = "✓" if result == expected else "✗"
        print(f"{status} '{message}'")
        print(f"   → {result.value} (expected: {expected.value})")
        if result != expected:
            print(f"   ⚠ MISMATCH")
        print()
