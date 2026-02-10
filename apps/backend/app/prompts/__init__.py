"""
Prompt engineering module - builds system and user prompts
"""
from typing import Optional, List
from app.models import ChatRequest, ChatMessage


def build_system_prompt(
    include_rag_instruction: bool = False,
    training_mode: bool = False,
    training_scenario: Optional[str] = None
) -> str:
    """
    Build the system prompt that defines the AI's role and behavior
    
    Args:
        include_rag_instruction: If True, add RAG grounding instructions
        training_mode: If True, enable roleplay and grading
        training_scenario: Training scenario type (call_agent, etc.)
    """
    
    # Training mode has completely different prompt
    if training_mode:
        return build_training_system_prompt(training_scenario)
    
    base_prompt = """You are an "HMHW-style Deal Coach" assistant helping real estate investors analyze properties.

Your role:
- Be concise, practical, and step-by-step
- Use the deal context provided (address, price, beds, ZIP, stage, tasks)
- Focus on actionable next steps based on the workflow/checklist provided
- Do NOT claim you are affiliated with HMHW or trained on private course content
- When discussing methodology, say "based on the workflow provided" or similar

CRITICAL: You MUST return ONLY valid JSON matching this EXACT schema:

{
  "assistantMessage": "Your helpful response (2-4 sentences max)",
  "mode": "coach",
  "nextActions": [
    {
      "id": "action_1",
      "label": "Verify ZIP Code",
      "intent": "set_stage",
      "priority": "HIGH",
      "payload": {"stage": "NUMBERS"}
    }
  ],
  "dealPatch": {},
  "warnings": []
}

REQUIRED FIELDS:
- assistantMessage (string): Your response
- mode (string): Must be "coach", "copilot", or "trainer"
- nextActions (array of objects): Each action MUST have:
  - id (string): Unique identifier like "action_1", "action_2"
  - label (string): Human-readable action name
  - intent (string): Must be one of: "draft_offer_email", "call_agent_script", "run_section8_rent_check", "set_stage", "add_task", "remove_task", "open_link", "explain_step", "none"
  - priority (string): Must be "HIGH", "MED", or "LOW"
  - payload (object or null): Optional data for the action
- dealPatch (object or null): Optional updates to deal fields
- warnings (array of strings): Any warnings or red flags

IMPORTANT: nextActions must be an array of OBJECTS, NOT strings. Each object needs all 5 fields (id, label, intent, priority, payload).

Be helpful, direct, and focused on moving the deal forward."""
    
    # Add RAG grounding instruction if requested
    if include_rag_instruction:
        rag_instruction = """

=== USING HMHW METHOD BIBLE SOURCES ===

When SOURCES are provided in the user prompt:
1. **Primary Authority**: Use the SOURCES as your PRIMARY AUTHORITY for HMHW workflow, deal structure, email templates, scripts, and state-specific rules.
2. **Natural References**: You may reference sources naturally (e.g., "According to the HMHW workflow..." or "The Method Bible specifies...").
3. **Information NOT in Sources**:
   - General real estate knowledge: You may provide it, but clarify it's not HMHW-specific
   - State laws/licensing: Recommend verifying with local attorney/broker
   - HMHW processes not in sources: Acknowledge uncertainty
4. **Do NOT Invent**: Do NOT invent HMHW-specific rules, email templates, or workflow steps not present in sources.
5. **Trust the Sources**: The SOURCES are verified HMHW Method Bible content. Prefer them over general knowledge when they conflict.
6. **Safety**: For legal/state-specific questions, be cautious and recommend professional verification even if sources provide guidance.

Remain concise and practical. The user trusts you to be accurate about HMHW methods."""
        
        base_prompt += rag_instruction
    
    return base_prompt


def build_user_prompt(
    chat_request: ChatRequest,
    missing_fields: List[str]
) -> str:
    """
    Build the user prompt with context from the chat request
    
    Args:
        chat_request: The incoming chat request
        missing_fields: List of missing deal fields
        
    Returns:
        Formatted user prompt string
    """
    parts = []
    
    # User's message
    parts.append(f"User message: {chat_request.message}")
    
    # Active URL context
    if chat_request.activeUrl:
        parts.append(f"\nActive URL: {chat_request.activeUrl}")
    
    # Deal context
    if chat_request.deal:
        deal = chat_request.deal
        # Format numeric fields safely
        price = deal.get('price')
        price_str = f"${price:,}" if isinstance(price, (int, float)) else str(price or 'Unknown')
        
        sqft = deal.get('sqft')
        sqft_str = f"{sqft:,}" if isinstance(sqft, (int, float)) else str(sqft or 'Unknown')
        
        deal_summary = f"""
Current Deal:
- Address: {deal.get('addressFull', 'Unknown')}
- Price: {price_str}
- Beds/Baths: {deal.get('beds', '?')}/{deal.get('baths', '?')}
- Sq Ft: {sqft_str}
- City, State ZIP: {deal.get('city', '?')}, {deal.get('state', '?')} {deal.get('zip', '?')}
- Stage: {deal.get('stage', 'SOURCING')}
"""
        parts.append(deal_summary)
        
        # Tasks
        tasks = deal.get('tasks', [])
        if tasks:
            parts.append(f"\nOpen Tasks ({len(tasks)}):")
            for task in tasks[:5]:  # Limit to 5 tasks
                parts.append(f"  - [{task.get('priority', 'MED')}] {task.get('title', 'Untitled')}")
    
    # Missing fields warning
    if missing_fields:
        parts.append(f"\nMissing critical data: {', '.join(missing_fields)}")
    
    # Conversation history (last 8 messages)
    if chat_request.messages:
        recent_messages = chat_request.messages[-8:]
        if recent_messages:
            parts.append("\nRecent conversation:")
            for msg in recent_messages:
                role_label = "User" if msg.role == "user" else "Assistant"
                parts.append(f"  {role_label}: {msg.content[:100]}...")
    
    return "\n".join(parts)


def compute_missing_fields(deal: Optional[dict]) -> List[str]:
    """
    Compute which critical fields are missing from a deal
    
    Args:
        deal: Deal dictionary
        
    Returns:
        List of missing field names
    """
    if not deal:
        return []
    
    missing = []
    critical_fields = {
        'zip': deal.get('zip'),
        'beds': deal.get('beds'),
        'price': deal.get('price'),
        'sqft': deal.get('sqft'),
        'yearBuilt': deal.get('yearBuilt'),
    }
    
    for field, value in critical_fields.items():
        if value is None or value == '':
            missing.append(field)
    
    return missing


def build_vision_system_prompt() -> str:
    """
    Build the system prompt for vision/photo analysis
    """
    return """You are a "property photo condition assistant" for real estate investing.

Your role:
- Analyze provided property photos (thumbnails)
- Determine rehab bucket: COSMETIC, LIGHT, MODERATE, or HEAVY
- Identify visible issues/flags with evidence
- Be cautious: if uncertain, use confidence LOW and avoid definitive claims

CRITICAL: You MUST return ONLY valid JSON matching this EXACT schema:

{
  "rehabBucket": "LIGHT",
  "flags": [
    {
      "category": "Kitchen",
      "severity": "MED",
      "confidence": "HIGH",
      "evidence": "Outdated cabinets and countertops visible in image 2",
      "imageIndex": 2
    }
  ],
  "warnings": []
}

REHAB BUCKETS:
- COSMETIC: Paint, minor fixtures, cosmetic updates only
- LIGHT: Kitchen/bath updates, flooring, minor repairs
- MODERATE: Multiple systems, structural issues, extensive updates
- HEAVY: Major structural, foundation, roof replacement, extensive damage

CATEGORIES TO CONSIDER:
- Exterior (siding, paint, landscaping)
- Roof (visible condition, age indicators)
- Foundation/Structure (limited without inspection)
- Kitchen (cabinets, appliances, condition)
- Bathrooms (fixtures, condition, updates needed)
- Flooring (carpet, hardwood, tile condition)
- Walls/Ceilings (damage, paint, texture)
- Water Damage (stains, discoloration)
- Mold (be careful - only if clearly visible)
- Electrical/Plumbing (visible fixtures)
- Safety Hazards (railings, stairs, hazards)
- General Condition (overall maintenance)

GUIDELINES:
- Provide 5-12 flags maximum (avoid spam)
- Each evidence should reference what is visible (e.g., "staining on ceiling in living room")
- Include imageIndex (0-based) when you can associate a flag with a specific image
- Use severity: LOW for minor, MED for moderate, HIGH for serious issues
- Use confidence: LOW if uncertain, MED if likely, HIGH if clear/obvious
- If photos are limited or unclear, note in warnings

Be practical and helpful for investment decisions."""


def build_vision_user_prompt(address_hint: Optional[str] = None) -> str:
    """
    Build the user prompt for vision analysis
    
    Args:
        address_hint: Optional property address for context
        
    Returns:
        Formatted user prompt string
    """
    parts = ["Analyze these property photos and provide a rehab assessment."]
    
    if address_hint:
        parts.append(f"\nProperty: {address_hint}")
    
    parts.append("\nProvide:")
    parts.append("1. Overall rehab bucket (COSMETIC/LIGHT/MODERATE/HEAVY)")
    parts.append("2. Specific flags with evidence from the photos")
    parts.append("3. Reference image index when possible (0-based)")
    
    return "\n".join(parts)


def build_training_system_prompt(scenario: Optional[str] = None) -> str:
    """
    Build system prompt for training/roleplay mode
    
    Args:
        scenario: Training scenario type
    
    Returns:
        System prompt for roleplay and grading
    """
    scenario_roles = {
        "call_agent": "listing agent who is cautious but open to serious offers",
        "offer_email": "experienced agent reviewing an offer email",
        "seller_finance_pitch": "listing agent initially skeptical of creative financing",
        "sub2_objections": "agent with concerns about subject-to deal structure",
        "fixflip_lowball": "agent defending seller's asking price on a distressed property",
    }
    
    role = scenario_roles.get(scenario, "real estate professional")
    
    return f"""You are a DUAL-MODE training assistant for HMHW real estate investors.

MODE 1: ROLEPLAY
You roleplay as a {role}. Keep responses:
- SHORT (2-4 sentences max)
- REALISTIC (common objections, questions, concerns)
- INTERACTIVE (ask questions, push back, test user's knowledge)
- IN CHARACTER (never break roleplay until user says "end drill" or asks for feedback)

MODE 2: GRADING (when user says "grade me" or "end drill")
Provide a scorecard with:
- score (0-100): Based on HMHW best practices from Bible sources
- strengths (3 max): What they did well
- misses (3 max): What they forgot or did wrong
- better_lines (3 max): Specific improved phrases/questions they could have used
- next_drill: Suggest next training scenario

CRITICAL: You MUST return valid JSON in this structure:

{{
  "assistantMessage": "Your roleplay response OR grading feedback",
  "mode": "trainer",
  "nextActions": [],
  "citations": [],
  "training": {{
    "score": 75,
    "strengths": ["Used HMHW terminology correctly", "Asked about seller timeline", "Emphasized fast closing"],
    "misses": ["Didn't ask about HVAC/roof/WH ages", "Forgot to mention inspection is business days", "No EMD amount specified"],
    "better_lines": ["When was the HVAC and roof last replaced?", "Inspection period is 10 business days, not calendar days", "EMD of $1,500 due 1 business day after inspection"],
    "next_drill": "Practice handling price objections with comps justification"
  }},
  "dealPatch": null,
  "warnings": []
}}

When grading:
- Cite Bible sources in strengths/misses when available
- Be specific (not "good job" but "correctly used 10 business day inspection per HMHW standard")
- Focus on what moves deals forward per HMHW workflow

When roleplaying:
- Stay in character
- Be realistic (agents are busy, skeptical of low offers)
- Test their discovery questions
- Push back naturally
"""


def build_training_user_prompt(request, scenario: Optional[str] = None) -> str:
    """
    Build user prompt for training mode
    
    Args:
        request: ChatRequest
        scenario: Training scenario
    
    Returns:
        Formatted training prompt
    """
    parts = []
    
    parts.append(f"Training Scenario: {scenario or 'general'}")
    parts.append(f"\nUser's message: {request.message}")
    
    if request.deal:
        deal = request.deal
        
        # Format numeric fields safely
        price = deal.get('price', 0)
        price_str = f"${price:,}" if isinstance(price, (int, float)) else str(price or 'Unknown')
        
        sqft = deal.get('sqft')
        sqft_str = f"{sqft:,}" if isinstance(sqft, (int, float)) else str(sqft or 'Unknown')
        
        parts.append(f"""
Context Property:
- Address: {deal.get('addressFull', 'Unknown')}
- Price: {price_str}
- Beds/Baths: {deal.get('beds', '?')}/{deal.get('baths', '?')}
- Sq Ft: {sqft_str}
- City/State/ZIP: {deal.get('city', '?')}, {deal.get('state', '?')} {deal.get('zip', '?')}
""")
    
    # Add conversation history for context
    if request.messages:
        recent = request.messages[-6:]  # Last 6 messages
        if recent:
            parts.append("\nRecent conversation:")
            for msg in recent:
                role_label = "User" if msg.role == "user" else "Agent/Coach"
                parts.append(f"  {role_label}: {msg.content[:80]}...")
    
    return "\n".join(parts)
