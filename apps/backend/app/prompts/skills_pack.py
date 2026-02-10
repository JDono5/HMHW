"""
Skills Pack - Reusable prompt blocks for HMHW workflows

Each skill provides concise, actionable guidance for specific deal types.
Max 1,200 chars per skill to keep prompts focused.
"""

SECTION8_SKILLS = """
=== SECTION 8 / DSCR RENTAL SKILLS ===

Key Rules:
• ZIP + BEDS matter most. Baths don't affect rent. Square footage is secondary.
• Rent Check: Use section8rent.com or similar. Beds matter, baths don't.
• DSCR Threshold: If offer ≥$70k → DSCR loan likely. If <$70k → Cash likely.
• Cash Flow Target: Net rent should cover PITI + buffer (~$200-300).
• Inspection: Typically 10 business days (not calendar days).
• EMD: Common amount $1,500, due 1 business day after inspection period ends.
• Submission: Accepted contract required. BBC pipeline reviews net cash flow, DSCR ratio.

Quick Math:
• DSCR = (Monthly Rent × 0.75) ÷ PITI
• Target DSCR ≥ 1.25 for most lenders
• Net Cash Flow ≈ (Rent × 0.80) - PITI

Critical Discovery:
- Confirm ZIP code (affects rent limits)
- Confirm beds (drives rent amount)
- Check year built, HVAC/roof/water heater ages
"""

FIXFLIP_SKILLS = """
=== FIX & FLIP / ARV ANALYSIS SKILLS ===

Core Formula:
• MAO (Maximum Allowable Offer) = (ARV × 0.70) - Rehab - Assignment Fee
• ARV = After Repair Value (use comps, Zillow estimates as starting point)
• Rehab: Always round UP to nearest tier (cosmetic: $10-20k, light: $20-40k, moderate: $40-80k, heavy: $80k+)

Discount Guidance:
• Cosmetic rehab: 30% discount typical
• Light-Moderate: 35-40% discount
• Heavy: 40-50% discount
• Adjust based on market conditions

Comps:
• Look for recent sales (last 3-6 months) within 0.5 miles
• Similar beds/baths/sqft
• As-is value vs. ARV gap indicates rehab scope

Red Flags:
• Foundation issues, structural problems
• Mold, water damage
• Permit/zoning violations

Discovery Questions:
- What's the as-is value based on recent comps?
- What's the ARV after rehab?
- What's the rehab scope and estimated cost?
"""

CREATIVE_SF_SKILLS = """
=== SELLER FINANCING / OWNER FINANCE SKILLS ===

Negotiation Approach:
• Lead with monthly payment reduction (seller cares about net cash)
• Example: Lower price by $100k ≈ $800/month payment reduction (rough rule)
• Down payment: Start 10%, can go 12-20% for lower prices (<$80k)
• Interest rate: Typically 0-3% (seller's existing rate or lower)
• Term: 5-10 years common, balloon at end
• Amortization: 30 years to keep payment low

Seller Benefits:
• Steady monthly income (better than lump sum in many cases)
• Tax advantages (spread capital gains over years)
• Higher sale price potential
• Faster closing, no bank hassles

Key Terms to Negotiate:
- Purchase price
- Down payment amount and timing
- Monthly payment amount
- Interest rate
- Term length (when balloon is due)
- Amortization period

Discovery:
- Is property free and clear or low mortgage balance?
- Seller's motivation and timeline
- Any financial pressure or need for lump sum?
"""

CREATIVE_SUB2_SKILLS = """
=== SUBJECT-TO DEAL STRUCTURE SKILLS ===

Core Concept:
• Take over existing mortgage payments without formal assumption
• Deed transfers to buyer, loan stays in seller's name
• Due-on-sale clause exists but rarely enforced if payments made on time

Framing (Use Carefully):
• "We take over your payments and handle the property"
• Avoid dumping full mechanics too early (causes fear)
• Emphasize: Seller's credit protected if we make payments on time
• Emphasize: Seller relieved of property burden

Protections for Seller:
• Missed payment clause (deed reverts if we miss 2+ payments)
• Insurance naming seller as additional insured
• Regular payment confirmations/proof
• LLC or trust for deed transfer (state-dependent)

Legal/Safety:
• State-specific rules vary (TX, AZ, etc. have different requirements)
• Recommend seller consult attorney (we never give legal advice)
• Never sign contracts as "Get to Closing" or "HMHW" - use personal/LLC name

Discovery:
- Existing mortgage balance and payment amount
- Seller's situation (job loss, relocation, distress level)
- Property equity (sub-to works best with low/negative equity)
"""

CONTRACTS_SKILLS = """
=== CONTRACTS & FORMS SKILLS ===

Key Documents:
• PSA (Purchase and Sale Agreement): State-approved form (TX: TREC, etc.)
• Addendum: Financing, inspection, seller finance terms
• LOI (Letter of Intent): Non-binding preliminary terms
• Termination Agreement: Exit contract during contingency period
• Assignment Agreement: Transfer contract to end buyer

Critical Rules:
• NEVER sign as "Get to Closing" or "HMHW" - use personal name or your LLC
• Always use state-approved forms (not custom contracts)
• Inspection period: Typically 10 business days
• EMD: $1,500 common, due 1 business day after inspection
• Financing contingency: Include if not cash offer

State-Specific:
• Each state has different required forms and disclosures
• Texas: TREC forms, third-party financing addendum
• Florida: "AS-IS" contract common
• Always verify local requirements or consult broker

Red Flags:
- Seller asking for unusual terms or upfront fees
- Unsigned or incomplete addendums
- Confusing or contradictory clauses
"""

SUBMISSION_SKILLS = """
=== DEAL SUBMISSION & DISPOSITION SKILLS ===

BBC Pipeline Steps:
1. Accepted contract (signed by both parties)
2. Upload to BBC portal (Skywatch, Propwire, etc.)
3. Underwriting review (3-7 days typical)
4. Approved / Declined / More Info Needed
5. If approved: Move to closing
6. If declined: Pivot to other buyers or strategies

Accepted Contract Types:
• Standard PSA with seller signature
• Addendums for financing, inspection, etc.
• Assignment agreement (if wholesaling)

What Underwriters Check:
• DSCR ratio (for rentals)
• Net cash flow
• Property condition (vision analysis helps)
• Comps and ARV (for fix/flip)
• Contract terms and contingencies

Emphasis:
• Inspection period = BUSINESS days (not calendar days)
• EMD due date = business days
• Response time for info requests = business days

Follow-Up:
• Check portal daily for status updates
• Respond to underwriter questions within 24-48 hours
• Have backup buyers/strategies ready
"""

NEGOTIATION_SKILLS = """
=== NEGOTIATION & AGENT CALL SKILLS ===

Call Structure:
1. Intro: "Hi, I'm [name], calling about [address]"
2. Rapport: Compliment listing, ask how long they've represented
3. Discovery: Ask open-ended questions (Why selling? Timeline? Flexibility?)
4. Proposal: Present offer with rationale
5. Objections: Address concerns with facts and benefits
6. Close: "Can we get this contract signed today?"

Common Objections & Responses:
• "Price too low" → "Based on comps and as-is condition, this reflects true market value"
• "Seller won't accept" → "What price/terms would work for seller's timeline?"
• "Need to see higher offers first" → "This is a strong cash/quick close offer. Timeline matters."
• "Needs to be listed longer" → "Seller benefits from certainty now vs. waiting for maybe"

Leverage Points:
• Fast closing (7-14 days if cash)
• No financing contingency (if cash)
• Flexible closing date (work with seller's timeline)
• As-is purchase (no repair requests)

Discovery Questions:
- Why is the seller moving/selling?
- What's their ideal timeline?
- Any offers yet? What's the feedback?
- Is there flexibility on price/terms?
- When can we get a signed contract?
"""


def get_skills_for_intent(intent: str) -> str:
    """
    Get the appropriate skills block for a given intent
    
    Args:
        intent: RouteIntent value as string
    
    Returns:
        Skills prompt block or empty string
    """
    skills_map = {
        "section8_dscr": SECTION8_SKILLS,
        "fix_and_flip": FIXFLIP_SKILLS,
        "creative_seller_finance": CREATIVE_SF_SKILLS,
        "creative_subject_to": CREATIVE_SUB2_SKILLS,
        "contracts_forms": CONTRACTS_SKILLS,
        "dispo_submission": SUBMISSION_SKILLS,
        "negotiation": NEGOTIATION_SKILLS,
    }
    
    return skills_map.get(intent, "")


if __name__ == "__main__":
    # Test skills blocks
    from app.rag.router import RouteIntent
    
    print("Testing Skills Pack:")
    print("=" * 60)
    
    for intent in [RouteIntent.SECTION8_DSCR, RouteIntent.FIX_AND_FLIP, RouteIntent.CREATIVE_SELLER_FINANCE]:
        skills = get_skills_for_intent(intent.value)
        print(f"\n{intent.value}:")
        print(f"Length: {len(skills)} chars")
        print(f"Preview: {skills[:200]}...")
