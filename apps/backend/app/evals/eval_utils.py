"""
Evaluation utilities for test validation
"""
from typing import List, Optional, Dict, Any
import json
from pathlib import Path
import logging

logger = logging.getLogger(__name__)


def load_golden_cases(dataset_path: Path) -> List[Dict]:
    """
    Load golden test cases from JSONL file
    
    Args:
        dataset_path: Path to golden dataset JSONL
    
    Returns:
        List of test case dictionaries
    """
    cases = []
    
    if not dataset_path.exists():
        raise FileNotFoundError(f"Dataset not found: {dataset_path}")
    
    with open(dataset_path, 'r', encoding='utf-8') as f:
        for line_num, line in enumerate(f, 1):
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            
            try:
                case = json.loads(line)
                cases.append(case)
            except json.JSONDecodeError as e:
                logger.warning(f"Invalid JSON at line {line_num}: {e}")
                continue
    
    return cases


def check_phrase_any(text: str, phrases: List[str]) -> tuple[bool, Optional[str]]:
    """
    Check if at least one phrase appears in text (case-insensitive)
    
    Args:
        text: Text to search
        phrases: List of phrases to check
    
    Returns:
        (found, matching_phrase or None)
    """
    if not phrases:
        return True, None
    
    text_lower = text.lower()
    for phrase in phrases:
        if phrase.lower() in text_lower:
            return True, phrase
    
    return False, None


def check_phrase_all(text: str, phrases: List[str]) -> tuple[bool, List[str]]:
    """
    Check if all phrases appear in text (case-insensitive)
    
    Args:
        text: Text to search
        phrases: List of phrases to check
    
    Returns:
        (all_found, list_of_missing_phrases)
    """
    if not phrases:
        return True, []
    
    text_lower = text.lower()
    missing = []
    
    for phrase in phrases:
        if phrase.lower() not in text_lower:
            missing.append(phrase)
    
    return len(missing) == 0, missing


def check_phrase_none(text: str, phrases: List[str]) -> tuple[bool, List[str]]:
    """
    Check that none of the phrases appear in text (case-insensitive)
    
    Args:
        text: Text to search
        phrases: List of phrases that should NOT appear
    
    Returns:
        (none_found, list_of_found_phrases)
    """
    if not phrases:
        return True, []
    
    text_lower = text.lower()
    found = []
    
    for phrase in phrases:
        if phrase.lower() in text_lower:
            found.append(phrase)
    
    return len(found) == 0, found


def validate_next_actions_schema(next_actions: Any) -> tuple[bool, Optional[str]]:
    """
    Validate nextActions array schema
    
    Args:
        next_actions: nextActions field from response
    
    Returns:
        (valid, error_message or None)
    """
    if next_actions is None:
        next_actions = []
    
    if not isinstance(next_actions, list):
        return False, f"nextActions must be array, got {type(next_actions).__name__}"
    
    allowed_intents = {
        "draft_offer_email",
        "call_agent_script",
        "run_section8_rent_check",
        "set_stage",
        "add_task",
        "remove_task",
        "open_link",
        "explain_step",
        "start_training_drill",
        "none"
    }
    
    allowed_priorities = {"HIGH", "MED", "LOW"}
    
    for idx, action in enumerate(next_actions):
        if not isinstance(action, dict):
            return False, f"Action {idx} must be object, got {type(action).__name__}"
        
        # Check required fields
        required_fields = ["id", "label", "intent", "priority"]
        for field in required_fields:
            if field not in action:
                return False, f"Action {idx} missing required field: {field}"
        
        # Validate intent
        intent = action.get("intent")
        if intent not in allowed_intents:
            return False, f"Action {idx} has invalid intent: {intent}"
        
        # Validate priority
        priority = action.get("priority")
        if priority not in allowed_priorities:
            return False, f"Action {idx} has invalid priority: {priority}"
    
    return True, None


def validate_training_response(response: Dict) -> tuple[bool, Optional[str]]:
    """
    Validate training mode response has required fields
    
    Args:
        response: Chat response dictionary
    
    Returns:
        (valid, error_message or None)
    """
    training = response.get("training")
    
    if training is None:
        return False, "training field is null"
    
    if not isinstance(training, dict):
        return False, f"training must be object, got {type(training).__name__}"
    
    required_fields = ["score", "strengths", "misses", "better_lines"]
    for field in required_fields:
        if field not in training:
            return False, f"training missing required field: {field}"
    
    # Validate score
    score = training.get("score")
    if not isinstance(score, (int, float)) or score < 0 or score > 100:
        return False, f"training.score must be 0-100, got {score}"
    
    # Validate arrays
    for field in ["strengths", "misses", "better_lines"]:
        value = training.get(field)
        if not isinstance(value, list):
            return False, f"training.{field} must be array"
    
    return True, None


if __name__ == "__main__":
    # Quick tests
    print("Testing phrase checks:")
    
    text = "The EMD is due 1 business day after inspection period ends"
    
    result, found = check_phrase_any(text, ["EMD", "earnest money"])
    print(f"  check_phrase_any: {result}, found='{found}'")
    
    result, missing = check_phrase_all(text, ["EMD", "business day"])
    print(f"  check_phrase_all: {result}, missing={missing}")
    
    result, found_bad = check_phrase_none(text, ["calendar days", "immediately"])
    print(f"  check_phrase_none: {result}, found={found_bad}")
    
    print("\nTesting nextActions validation:")
    
    valid_actions = [
        {
            "id": "action_1",
            "label": "Test Action",
            "intent": "set_stage",
            "priority": "HIGH",
            "payload": {}
        }
    ]
    
    result, error = validate_next_actions_schema(valid_actions)
    print(f"  Valid actions: {result}, error={error}")
    
    invalid_actions = [
        {
            "id": "action_1",
            "label": "Test",
            "intent": "invalid_intent",
            "priority": "HIGH"
        }
    ]
    
    result, error = validate_next_actions_schema(invalid_actions)
    print(f"  Invalid actions: {result}, error={error}")
