"""
Unit tests for evaluation utilities
"""
import pytest
from app.evals.eval_utils import (
    check_phrase_any,
    check_phrase_all,
    check_phrase_none,
    validate_next_actions_schema,
    validate_training_response
)
from app.rag.bible_manifest import compute_chunk_ids_hash


class TestPhraseChecks:
    """Tests for phrase checking functions"""
    
    def test_check_phrase_any_found(self):
        """Should find at least one phrase"""
        text = "The EMD is due 1 business day after inspection"
        phrases = ["EMD", "earnest money", "escrow"]
        
        found, matched = check_phrase_any(text, phrases)
        
        assert found is True
        assert matched == "EMD"
    
    def test_check_phrase_any_not_found(self):
        """Should not find any phrase"""
        text = "This is about something else"
        phrases = ["EMD", "earnest money"]
        
        found, matched = check_phrase_any(text, phrases)
        
        assert found is False
        assert matched is None
    
    def test_check_phrase_any_case_insensitive(self):
        """Should be case-insensitive"""
        text = "the emd is DUE"
        phrases = ["EMD", "DUE"]
        
        found, matched = check_phrase_any(text, phrases)
        
        assert found is True
    
    def test_check_phrase_any_empty(self):
        """Should return True for empty phrases list"""
        text = "any text"
        phrases = []
        
        found, matched = check_phrase_any(text, phrases)
        
        assert found is True
        assert matched is None
    
    def test_check_phrase_all_found(self):
        """Should find all phrases"""
        text = "The EMD is due 1 business day after inspection period"
        phrases = ["EMD", "business day", "inspection"]
        
        found, missing = check_phrase_all(text, phrases)
        
        assert found is True
        assert missing == []
    
    def test_check_phrase_all_missing(self):
        """Should detect missing phrases"""
        text = "The EMD is due after inspection"
        phrases = ["EMD", "business day", "inspection"]
        
        found, missing = check_phrase_all(text, phrases)
        
        assert found is False
        assert "business day" in missing
    
    def test_check_phrase_all_case_insensitive(self):
        """Should be case-insensitive"""
        text = "emd and INSPECTION and business DAY"
        phrases = ["EMD", "inspection", "Business Day"]
        
        found, missing = check_phrase_all(text, phrases)
        
        assert found is True
        assert missing == []
    
    def test_check_phrase_none_ok(self):
        """Should pass when no forbidden phrases found"""
        text = "This talks about business days only"
        phrases = ["calendar days", "immediately", "ASAP"]
        
        ok, found_bad = check_phrase_none(text, phrases)
        
        assert ok is True
        assert found_bad == []
    
    def test_check_phrase_none_found(self):
        """Should detect forbidden phrases"""
        text = "EMD due immediately after calendar days expire"
        phrases = ["calendar days", "immediately"]
        
        ok, found_bad = check_phrase_none(text, phrases)
        
        assert ok is False
        assert len(found_bad) == 2
        assert "calendar days" in found_bad
        assert "immediately" in found_bad


class TestNextActionsValidation:
    """Tests for nextActions schema validation"""
    
    def test_valid_actions(self):
        """Should accept valid nextActions"""
        actions = [
            {
                "id": "action_1",
                "label": "Test Action",
                "intent": "set_stage",
                "priority": "HIGH",
                "payload": {"stage": "NUMBERS"}
            },
            {
                "id": "action_2",
                "label": "Another Action",
                "intent": "add_task",
                "priority": "MED",
                "payload": None
            }
        ]
        
        valid, error = validate_next_actions_schema(actions)
        
        assert valid is True
        assert error is None
    
    def test_empty_actions(self):
        """Should accept empty array"""
        actions = []
        
        valid, error = validate_next_actions_schema(actions)
        
        assert valid is True
        assert error is None
    
    def test_none_actions(self):
        """Should accept None (treated as empty)"""
        valid, error = validate_next_actions_schema(None)
        
        assert valid is True
        assert error is None
    
    def test_not_array(self):
        """Should reject non-array"""
        actions = {"not": "an array"}
        
        valid, error = validate_next_actions_schema(actions)
        
        assert valid is False
        assert "must be array" in error
    
    def test_action_not_object(self):
        """Should reject non-object action"""
        actions = ["string action"]
        
        valid, error = validate_next_actions_schema(actions)
        
        assert valid is False
        assert "must be object" in error
    
    def test_missing_required_field(self):
        """Should reject action missing required fields"""
        actions = [
            {
                "id": "action_1",
                "label": "Test",
                # missing intent and priority
            }
        ]
        
        valid, error = validate_next_actions_schema(actions)
        
        assert valid is False
        assert "missing required field" in error
    
    def test_invalid_intent(self):
        """Should reject invalid intent"""
        actions = [
            {
                "id": "action_1",
                "label": "Test",
                "intent": "invalid_intent_name",
                "priority": "HIGH"
            }
        ]
        
        valid, error = validate_next_actions_schema(actions)
        
        assert valid is False
        assert "invalid intent" in error
    
    def test_invalid_priority(self):
        """Should reject invalid priority"""
        actions = [
            {
                "id": "action_1",
                "label": "Test",
                "intent": "set_stage",
                "priority": "URGENT"  # Not allowed
            }
        ]
        
        valid, error = validate_next_actions_schema(actions)
        
        assert valid is False
        assert "invalid priority" in error


class TestTrainingValidation:
    """Tests for training response validation"""
    
    def test_valid_training(self):
        """Should accept valid training response"""
        response = {
            "training": {
                "score": 75,
                "strengths": ["Good point 1", "Good point 2"],
                "misses": ["Miss 1"],
                "better_lines": ["Better line 1", "Better line 2"],
                "next_drill": "Next scenario"
            }
        }
        
        valid, error = validate_training_response(response)
        
        assert valid is True
        assert error is None
    
    def test_training_none(self):
        """Should reject null training"""
        response = {"training": None}
        
        valid, error = validate_training_response(response)
        
        assert valid is False
        assert "training field is null" in error
    
    def test_training_not_object(self):
        """Should reject non-object training"""
        response = {"training": "not an object"}
        
        valid, error = validate_training_response(response)
        
        assert valid is False
        assert "must be object" in error
    
    def test_missing_required_field(self):
        """Should reject missing required fields"""
        response = {
            "training": {
                "score": 75,
                "strengths": []
                # missing misses and better_lines
            }
        }
        
        valid, error = validate_training_response(response)
        
        assert valid is False
        assert "missing required field" in error
    
    def test_invalid_score(self):
        """Should reject invalid score"""
        response = {
            "training": {
                "score": 150,  # Out of range
                "strengths": [],
                "misses": [],
                "better_lines": []
            }
        }
        
        valid, error = validate_training_response(response)
        
        assert valid is False
        assert "score must be 0-100" in error
    
    def test_non_array_fields(self):
        """Should reject non-array for list fields"""
        response = {
            "training": {
                "score": 75,
                "strengths": "not an array",
                "misses": [],
                "better_lines": []
            }
        }
        
        valid, error = validate_training_response(response)
        
        assert valid is False
        assert "must be array" in error


class TestManifestHashing:
    """Tests for Bible manifest hashing"""
    
    def test_hash_stable(self):
        """Should produce stable hash for same input"""
        chunk_ids = ["chunk_abc", "chunk_def", "chunk_ghi"]
        
        hash1 = compute_chunk_ids_hash(chunk_ids)
        hash2 = compute_chunk_ids_hash(chunk_ids)
        
        assert hash1 == hash2
    
    def test_hash_order_independent(self):
        """Should produce same hash regardless of input order"""
        chunk_ids1 = ["chunk_abc", "chunk_def", "chunk_ghi"]
        chunk_ids2 = ["chunk_ghi", "chunk_abc", "chunk_def"]
        
        hash1 = compute_chunk_ids_hash(chunk_ids1)
        hash2 = compute_chunk_ids_hash(chunk_ids2)
        
        assert hash1 == hash2
    
    def test_hash_different_content(self):
        """Should produce different hash for different content"""
        chunk_ids1 = ["chunk_abc", "chunk_def"]
        chunk_ids2 = ["chunk_abc", "chunk_xyz"]
        
        hash1 = compute_chunk_ids_hash(chunk_ids1)
        hash2 = compute_chunk_ids_hash(chunk_ids2)
        
        assert hash1 != hash2
    
    def test_hash_empty(self):
        """Should handle empty list"""
        chunk_ids = []
        
        hash_result = compute_chunk_ids_hash(chunk_ids)
        
        assert isinstance(hash_result, str)
        assert len(hash_result) == 64  # SHA256 hex length


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
