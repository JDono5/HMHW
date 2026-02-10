# Quick Test Guide: Section 10.5 Router + Training

## 1. Test Intent Router (API)

### Start Backend
```bash
cd f:\HMHW\apps\backend
python -m uvicorn app.main:app --reload
```

### Test Fix & Flip Intent
```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"How do I calculate MAO?\"}"
```

**Expected**: `debug.intent: "fix_and_flip"`, `debug.skills_used: true`

### Test Section 8 Intent
```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"How do I run a Section 8 rent check?\"}"
```

**Expected**: `debug.intent: "section8_dscr"`, response mentions rent/beds/zip

### Test Subject-To Intent
```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"How does subject to work?\"}"
```

**Expected**: `debug.intent: "creative_subject_to"`

## 2. Test Training Mode (API)

### Start Roleplay
```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"Hi, I am calling about the listing on Main Street\", \"trainingMode\": true, \"trainingScenario\": \"call_agent\"}"
```

**Expected**: 
- `mode: "trainer"`
- `assistantMessage` contains agent response (short, realistic)
- No `training` field (grading not requested yet)

### Request Grading
```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"grade me\", \"trainingMode\": true, \"trainingScenario\": \"call_agent\"}"
```

**Expected**:
- `training.score`: 0-100
- `training.strengths`: array of strings
- `training.misses`: array of strings
- `training.better_lines`: array of strings
- `training.next_drill`: string

## 3. Test Training Mode (UI)

### Setup
1. Reload extension in Chrome
2. Open side panel
3. Ensure backend is running and connected

### Test Workflow
1. **Enable Training**: Toggle "🎭 Training Mode" on
2. **Select Scenario**: Choose "Agent Call" from dropdown
3. **Start Conversation**: Type "Hi, I'm calling about the property on Oak Street"
4. **Verify Roleplay**: 
   - Message should show "🎭 Agent/Coach" label
   - Response should be short and in-character
5. **Continue**: Type a follow-up (e.g., "Is the seller flexible on price?")
6. **Request Grading**: Type "grade me"
7. **Verify Scorecard**:
   - Score circle appears (0-100)
   - Color matches score (red/yellow/green/blue)
   - Strengths list shows (✅)
   - Misses list shows (⚠️)
   - Better Lines show (💡)
   - "Next Drill" button appears

## 4. Test Intent Routing (Unit Tests)

```bash
cd f:\HMHW\apps\backend
pytest tests/test_router.py -v
```

**Expected**: All tests pass (~20 test cases)

## 5. Verify Skills Injection

### Check Debug Output
With backend in DEV_MODE=true, send any chat request and check:
```json
{
  "debug": {
    "intent": "fix_and_flip",
    "skills_used": true,
    "skills_chars": 1234,
    "rag_used": true,
    "rag_chunks": 4
  }
}
```

## 6. Test All Training Scenarios

### Scenarios to Test
1. ✅ `call_agent`: Agent call roleplay
2. ✅ `offer_email`: Offer email review
3. ✅ `seller_finance_pitch`: Seller finance pitch
4. ✅ `sub2_objections`: Subject-to objections
5. ✅ `fixflip_lowball`: Fix & flip lowball negotiation

**For Each**:
- Start conversation
- Get 2-3 roleplay responses
- Request grading
- Verify scorecard appears with relevant feedback

## 7. Verify Tag Boosting

### Test MAO Query
```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"How do I calculate MAO?\"}"
```

**Check**:
- `debug.intent: "fix_and_flip"`
- `debug.boost_tags: ["fix_flip", "arv", "rehab", "mao", ...]`
- `citations` should include chunks with relevant tags

## 8. Test Start Training Drill Action

### Via NextAction
If LLM returns a `start_training_drill` action:
1. Click the action button
2. Verify training mode enables
3. Verify scenario is set
4. Verify roleplay begins

(This may require prompting LLM to suggest training, e.g., "I want to practice agent calls")

## Common Issues

### Router classifies everything as SMALL_TALK
- Check keywords in `router.py`
- Verify message isn't too short (<3 words)

### Skills not appearing
- Check `debug.skills_used` is `true`
- Verify intent is not `SMALL_TALK`

### Training scorecard blank
- Ensure message contains "grade me" or "end drill"
- Check `response.training` is not `null`

### Frontend not showing training toggle
- Rebuild extension: `npm run build:extension`
- Reload extension in Chrome

## Success Criteria

✅ Router correctly classifies 10+ different query types  
✅ Skills injection adds relevant guidance to responses  
✅ Training mode enables and shows roleplay badge  
✅ Scorecard appears with score, strengths, misses, better lines  
✅ All 5 training scenarios work end-to-end  
✅ Tag boosting improves RAG relevance for each intent  

---

**Ready to test!** Start with API tests, then move to UI.
