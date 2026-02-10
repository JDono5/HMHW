# Section 10.5: Coach Router + Skills Pack + Training Mode

## Overview

Section 10.5 adds three major enhancements to the HMHW Coach:

1. **Intent Router**: Intelligently classifies user messages into workflow-specific intents
2. **Skills Pack**: Reusable prompt modules that provide targeted guidance for each deal type
3. **Training Mode**: Interactive roleplay with grading and feedback for skill development

## 1. Intent Router

### Purpose
Automatically determine what the user is trying to accomplish and route to appropriate context/skills.

### Implementation
**File**: `apps/backend/app/rag/router.py`

### Route Intents
- `SECTION8_DSCR`: Section 8 rental analysis, DSCR calculations
- `FIX_AND_FLIP`: ARV/MAO calculations, rehab estimates
- `CREATIVE_SELLER_FINANCE`: Owner financing, balloon payments
- `CREATIVE_SUBJECT_TO`: Subject-to deal structure
- `CONTRACTS_FORMS`: PSA, addendums, legal documents
- `NEGOTIATION`: Agent calls, objection handling
- `DISPO_SUBMISSION`: BBC pipeline, underwriting
- `GENERAL_GLOSSARY`: Terminology definitions
- `TOOLING_EXTENSION_HELP`: Extension usage questions
- `SMALL_TALK`: Acknowledgements, greetings

### Routing Logic
1. **Keyword matching**: Scans message for intent-specific keywords
2. **Deal stage heuristic**: Uses deal context (stage, missing fields) as tie-breaker
3. **Priority ranking**: More specific intents (subject-to) win over general ones (seller finance)
4. **Deterministic**: No LLM calls—fast and predictable

### Example
```python
from app.rag.router import route_intent, get_intent_tags

intent = route_intent("How do I calculate MAO?", deal=None)
# Returns: RouteIntent.FIX_AND_FLIP

tags = get_intent_tags(intent)
# Returns: ["fix_flip", "arv", "rehab", "mao", "analysis", "inspection"]
```

## 2. Skills Pack

### Purpose
Provide concise, HMHW-specific guidance for each workflow type.

### Implementation
**File**: `apps/backend/app/prompts/skills_pack.py`

### Skills Blocks
Each skill is a ~1,200 char prompt block with:
- Key rules and formulas
- Quick math/heuristics
- Discovery questions
- Red flags / safety notes

### Available Skills
1. **SECTION8_SKILLS**: ZIP+beds matter, DSCR threshold ($70k), inspection/EMD rules
2. **FIXFLIP_SKILLS**: MAO formula, rehab tiers, comp analysis
3. **CREATIVE_SF_SKILLS**: Monthly payment negotiation, down payment heuristics
4. **CREATIVE_SUB2_SKILLS**: Takeover framing, seller protections, state rules
5. **CONTRACTS_SKILLS**: State-approved forms, EMD/inspection timelines
6. **SUBMISSION_SKILLS**: BBC pipeline steps, underwriter checks, business days
7. **NEGOTIATION_SKILLS**: Call structure, objection responses, leverage points

### Integration
Skills are automatically injected into the LLM prompt based on the routed intent:

```python
from app.prompts.skills_pack import get_skills_for_intent

skills = get_skills_for_intent("fix_and_flip")
# Returns FIXFLIP_SKILLS prompt block
```

The `/chat` endpoint automatically:
1. Routes the intent
2. Gets relevant skills
3. Boosts RAG retrieval with intent tags
4. Injects skills + RAG context into prompt

## 3. Training Mode

### Purpose
Interactive roleplay scenarios with real-time grading to practice HMHW workflows.

### How It Works

#### Backend (Roleplay + Grading)
**File**: `apps/backend/app/prompts.py` → `build_training_system_prompt()`

When `trainingMode=true`:
- LLM switches to **dual-mode** operation:
  1. **Roleplay**: Act as agent/counterparty (short, realistic responses)
  2. **Grading**: When user says "grade me" or "end drill", return scorecard

#### Training Scenarios
- `call_agent`: Roleplay as listing agent
- `offer_email`: Review an offer email draft
- `seller_finance_pitch`: Agent skeptical of creative financing
- `sub2_objections`: Agent with subject-to concerns
- `fixflip_lowball`: Agent defending seller's asking price

#### Scorecard Structure
```typescript
{
  score: 75,  // 0-100
  strengths: [
    "Correctly used 10 business day inspection per HMHW standard",
    "Asked about HVAC/roof/water heater ages",
    "Emphasized fast closing as leverage"
  ],
  misses: [
    "Didn't specify EMD amount ($1,500 typical)",
    "Forgot to mention inspection is business days, not calendar days",
    "No discovery about seller's timeline"
  ],
  better_lines: [
    "When was the HVAC and roof last replaced?",
    "EMD of $1,500 due 1 business day after inspection",
    "What's the seller's ideal closing timeline?"
  ],
  next_drill: "Practice handling price objections with comps justification"
}
```

#### Frontend (UI)
**Files**:
- `apps/extension/src/sidepanel/components/TrainingScorecard.tsx`: Scorecard display
- `apps/extension/src/sidepanel/App.tsx`: Training toggle, scenario selector

**Features**:
- Training Mode toggle in header
- Scenario dropdown (5 scenarios)
- Roleplay badge (🎭) on messages
- Scorecard rendering with:
  - Score circle (color-coded)
  - Strengths (✅)
  - Misses (⚠️)
  - Better Lines (💡)
  - "Start Next Drill" button

### Usage Flow

1. **Enable Training Mode**: Toggle "🎭 Training Mode" in extension header
2. **Select Scenario**: Choose from dropdown (e.g., "Agent Call")
3. **Start Drill**: Send a message or click "start drill" action
4. **Roleplay**: LLM responds as agent; practice your lines
5. **Get Graded**: Say "grade me" or "end drill"
6. **Review Scorecard**: See score, strengths, misses, better lines
7. **Next Drill**: Click "Start Next Drill" to continue

### Example Training Session

**User**: (Enables Training Mode → "Agent Call")  
**User**: "Hi, I'm calling about the property on Main Street. Is it still available?"

**Coach (Roleplay)**: "Yes, it is. Are you a cash buyer or do you need financing? We've had a lot of interest."

**User**: "I'm a cash buyer. I can close in 14 days. What's the seller's timeline?"

**Coach (Roleplay)**: "The seller wants to close quickly, but your offer of $180k is way too low. The house is listed at $250k."

**User**: "I understand, but based on comps in the area and the as-is condition, $180k reflects true market value. I can offer a 10 business day inspection with EMD of $1,500."

**User**: "grade me"

**Coach (Grading)**:
```
Score: 78

✅ Strengths:
- Mentioned 10 business day inspection (HMHW standard)
- Specified EMD amount ($1,500)
- Emphasized fast closing as leverage

⚠️ Misses:
- Didn't ask about HVAC/roof/water heater ages (critical discovery)
- Didn't ask why seller is moving (motivation is key)
- Could have offered more flexibility on closing date to match seller's timeline

💡 Better Lines:
- "Before we finalize, when was the HVAC, roof, and water heater last replaced?"
- "What's driving the seller's timeline? Are they relocating or just downsizing?"
- "I'm flexible on closing date—what works best for the seller?"

Next Drill: Practice handling price objections with detailed comps justification
```

## 4. New API Changes

### ChatRequest
```typescript
{
  message: string;
  deal?: Deal;
  messages?: ChatMessage[];
  trainingMode?: boolean;          // NEW
  trainingScenario?: TrainingScenario;  // NEW
}
```

### ChatResponse
```typescript
{
  assistantMessage: string;
  mode?: "coach" | "copilot" | "trainer";  // "trainer" when trainingMode=true
  nextActions?: NextAction[];
  citations?: Citation[];
  training?: TrainingResult;  // NEW: Scorecard when grading
  debug?: Record<string, any>;
}
```

### NextAction Intent
Added new intent: `start_training_drill`

Payload:
```json
{
  "scenario": "call_agent",
  "difficulty": "easy"
}
```

## 5. File Structure

### Backend
```
apps/backend/
├── app/
│   ├── rag/
│   │   ├── router.py                    # NEW: Intent routing
│   │   ├── prompt_injector.py           # UPDATED: Tag boosting
│   │   └── ...
│   ├── prompts/
│   │   ├── __init__.py                  # NEW
│   │   └── skills_pack.py               # NEW: Skills modules
│   ├── prompts.py                       # UPDATED: Training prompts
│   ├── models.py                        # UPDATED: Training fields
│   └── main.py                          # UPDATED: Router + skills integration
├── tests/
│   └── test_router.py                   # NEW: Router tests
└── docs/
    └── SECTION_10_5_ROUTER_SKILLS_TRAINING.md  # This file
```

### Frontend
```
apps/extension/
├── src/
│   ├── sidepanel/
│   │   ├── App.tsx                      # UPDATED: Training state
│   │   └── components/
│   │       └── TrainingScorecard.tsx    # NEW: Scorecard UI
│   └── lib/
│       └── actionExecutor.ts            # UPDATED: start_training_drill
└── ...
```

### Shared
```
packages/shared/
└── src/
    └── types.ts                         # UPDATED: Training types
```

## 6. Testing

### Run Router Tests
```bash
cd apps/backend
pytest tests/test_router.py -v
```

### Test Intent Routing
```bash
cd apps/backend
python -m app.rag.router
```

### Test Skills Pack
```bash
cd apps/backend
python -m app.prompts.skills_pack
```

### Manual Testing

#### 1. Test Intent Routing
```bash
# Start backend
cd apps/backend
python -m uvicorn app.main:app --reload

# Test chat with different intents
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "How do I calculate MAO?",
    "deal": null
  }'

# Check debug.intent in response
```

#### 2. Test Training Mode (API)
```bash
# Start roleplay
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Hi, I am calling about the listing on Main Street",
    "trainingMode": true,
    "trainingScenario": "call_agent"
  }'

# Request grading
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "grade me",
    "trainingMode": true,
    "trainingScenario": "call_agent"
  }'

# Check response.training for scorecard
```

#### 3. Test Training Mode (UI)
1. Open Chrome Extension
2. Toggle "🎭 Training Mode" on
3. Select scenario: "Agent Call"
4. Send message: "Hi, I'm calling about the property"
5. Continue conversation
6. Send: "grade me"
7. Verify scorecard appears with score, strengths, misses, better lines

## 7. Key Benefits

### Intent Router
- ✅ Consistent workflow selection
- ✅ No manual categorization needed
- ✅ Context-aware based on deal state
- ✅ Fast and deterministic (no LLM delay)

### Skills Pack
- ✅ Consistent HMHW guidance across all chats
- ✅ Reduces hallucination (specific formulas/rules)
- ✅ Easier to maintain than scattered prompts
- ✅ Can cite Bible sources naturally

### Training Mode
- ✅ Practice without real consequences
- ✅ Specific, actionable feedback
- ✅ Grounded in HMHW Method Bible best practices
- ✅ Repeatable drills for skill mastery
- ✅ Progressive difficulty (future enhancement)

## 8. Configuration

### Environment Variables
No new env vars required. All routing and skills are built-in.

### Customization
To add new intents or skills:

1. **Add Intent**: Update `RouteIntent` enum in `router.py`
2. **Add Keywords**: Update `INTENT_KEYWORDS` mapping
3. **Add Tags**: Update `get_intent_tags()` mapping
4. **Add Skills**: Create new skill block in `skills_pack.py`
5. **Add Scenario**: Update `trainingScenario` type in `models.py` and `types.ts`

## 9. Performance Notes

- **Router**: ~1ms overhead (keyword matching only)
- **Skills Injection**: Adds ~1,200 chars to prompt (~300 tokens)
- **Training Mode**: No significant overhead; same LLM call pattern

## 10. Troubleshooting

### Router not classifying correctly
- Check `debug.intent` in `/chat` response
- Verify keywords in `INTENT_KEYWORDS` match your query
- Consider adding more keywords or adjusting priority

### Skills not appearing
- Check `debug.skills_used` and `debug.skills_chars`
- Verify intent is not `SMALL_TALK` (no skills for small talk)

### Training scorecard not showing
- Verify `trainingMode: true` in request
- Check that message contains "grade me" or similar
- Verify response includes `training` field (not null)

### Scorecard missing citations
- Training scorecard uses RAG when available
- Check `citations` array in response
- Ensure Bible chunks are ingested and Qdrant is running

## 11. Future Enhancements

1. **Dynamic Difficulty**: Adjust roleplay complexity based on user performance
2. **Multi-turn Drills**: Track conversation state across multiple exchanges
3. **Leaderboard**: Compare scores with other users (anonymized)
4. **Custom Scenarios**: Allow users to create their own training scenarios
5. **Voice Mode**: Practice call scripts with speech-to-text
6. **Certification**: Complete all drills to earn HMHW Coach badge

---

**Section 10.5 Complete**: Your HMHW Coach now intelligently routes conversations, provides targeted guidance, and offers interactive training experiences!
