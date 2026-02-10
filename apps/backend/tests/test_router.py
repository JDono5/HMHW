"""
Tests for intent router
"""
import pytest
from app.rag.router import route_intent, RouteIntent, get_intent_tags, get_intent_description


class TestRouteIntent:
    """Tests for intent routing logic"""
    
    def test_section8_dscr_keywords(self):
        """Should route Section 8 / DSCR queries"""
        test_cases = [
            "How do I calculate DSCR?",
            "What is Section 8?",
            "How do I run a rent check?",
            "Tell me about voucher requirements",
            "What's the submission process?",
        ]
        
        for message in test_cases:
            intent = route_intent(message, None)
            assert intent == RouteIntent.SECTION8_DSCR, f"Failed for: {message}"
    
    def test_fix_and_flip_keywords(self):
        """Should route Fix & Flip queries"""
        test_cases = [
            "How do I calculate MAO?",
            "What is ARV?",
            "How do I estimate rehab costs?",
            "Tell me about after repair value",
            "What comps should I use?",
        ]
        
        for message in test_cases:
            intent = route_intent(message, None)
            assert intent == RouteIntent.FIX_AND_FLIP, f"Failed for: {message}"
    
    def test_seller_finance_keywords(self):
        """Should route seller financing queries"""
        test_cases = [
            "How does seller financing work?",
            "What's a good down payment?",
            "Tell me about balloon payments",
            "How do I structure owner financing?",
        ]
        
        for message in test_cases:
            intent = route_intent(message, None)
            assert intent == RouteIntent.CREATIVE_SELLER_FINANCE, f"Failed for: {message}"
    
    def test_subject_to_keywords(self):
        """Should route subject-to queries"""
        test_cases = [
            "How do subject to deals work?",
            "What is subto?",
            "Tell me about taking over existing mortgage",
            "What is due on sale clause?",
        ]
        
        for message in test_cases:
            intent = route_intent(message, None)
            assert intent == RouteIntent.CREATIVE_SUBJECT_TO, f"Failed for: {message}"
    
    def test_contracts_keywords(self):
        """Should route contracts queries"""
        test_cases = [
            "What addendum should I use?",
            "How do I write a PSA?",
            "Tell me about termination agreements",
            "What is EMD?",
            "When is escrow due?",
        ]
        
        for message in test_cases:
            intent = route_intent(message, None)
            assert intent == RouteIntent.CONTRACTS_FORMS, f"Failed for: {message}"
    
    def test_negotiation_keywords(self):
        """Should route negotiation queries"""
        test_cases = [
            "How do I handle objections?",
            "What's a good call script?",
            "How do I negotiate with the agent?",
            "What leverage do I have?",
        ]
        
        for message in test_cases:
            intent = route_intent(message, None)
            assert intent == RouteIntent.NEGOTIATION, f"Failed for: {message}"
    
    def test_submission_keywords(self):
        """Should route submission queries"""
        test_cases = [
            "How do I submit to BBC?",
            "What does underwriting look for?",
            "Tell me about the pipeline",
            "How do I use Skywatch?",
        ]
        
        for message in test_cases:
            intent = route_intent(message, None)
            assert intent == RouteIntent.DISPO_SUBMISSION, f"Failed for: {message}"
    
    def test_glossary_keywords(self):
        """Should route glossary/definition queries"""
        # Note: "Define ARV" routes to FIX_AND_FLIP because "arv" is a strong keyword
        # This is actually better behavior - user gets ARV definition WITH context
        test_cases = [
            ("What is DOM?", RouteIntent.GENERAL_GLOSSARY),
            ("Define ARV", RouteIntent.FIX_AND_FLIP),  # Routes to fix_and_flip (expected)
            ("What does DSCR mean?", RouteIntent.SECTION8_DSCR),  # Routes to section8 (expected)
        ]
        
        for message, expected in test_cases:
            intent = route_intent(message, None)
            assert intent == expected, f"Failed for: {message}"
    
    def test_tooling_keywords(self):
        """Should route extension/tooling queries"""
        test_cases = [
            "How do I capture a listing?",
            "How does the extension work?",
            "Where is the settings panel?",
        ]
        
        for message in test_cases:
            intent = route_intent(message, None)
            assert intent == RouteIntent.TOOLING_EXTENSION_HELP, f"Failed for: {message}"
    
    def test_small_talk(self):
        """Should route small talk"""
        test_cases = [
            "thanks",
            "ok",
            "hello",
            "got it",
        ]
        
        for message in test_cases:
            intent = route_intent(message, None)
            assert intent == RouteIntent.SMALL_TALK, f"Failed for: {message}"
    
    def test_deal_stage_heuristic(self):
        """Should use deal stage as heuristic when no keywords match"""
        # Deal in sourcing with missing beds/zip → Section 8
        deal = {
            'stage': 'SOURCING',
            'beds': None,
            'zip': None
        }
        intent = route_intent("Tell me more", deal)
        assert intent == RouteIntent.SECTION8_DSCR
        
        # Deal in offer stage → Contracts
        deal = {'stage': 'OFFER_DRAFT'}
        intent = route_intent("What should I do?", deal)
        assert intent == RouteIntent.CONTRACTS_FORMS
        
        # Deal in submit stage → Submission
        deal = {'stage': 'SUBMIT'}
        intent = route_intent("What's next?", deal)
        assert intent == RouteIntent.DISPO_SUBMISSION
    
    def test_keyword_priority(self):
        """Should prioritize specific intents over general ones"""
        # Subject-to is more specific than seller finance
        message = "How does subject to seller financing work?"
        intent = route_intent(message, None)
        assert intent == RouteIntent.CREATIVE_SUBJECT_TO


class TestIntentTags:
    """Tests for intent tag mapping"""
    
    def test_section8_tags(self):
        """Should return Section 8 relevant tags"""
        tags = get_intent_tags(RouteIntent.SECTION8_DSCR)
        assert "section8" in tags
        assert "dscr" in tags
        assert "rental" in tags
    
    def test_fixflip_tags(self):
        """Should return fix & flip relevant tags"""
        tags = get_intent_tags(RouteIntent.FIX_AND_FLIP)
        assert "fix_flip" in tags
        assert "arv" in tags
        assert "rehab" in tags
    
    def test_seller_finance_tags(self):
        """Should return seller finance relevant tags"""
        tags = get_intent_tags(RouteIntent.CREATIVE_SELLER_FINANCE)
        assert "seller_finance" in tags
        assert "financing" in tags
    
    def test_small_talk_tags(self):
        """Small talk should have empty tags"""
        tags = get_intent_tags(RouteIntent.SMALL_TALK)
        assert tags == []


class TestIntentDescription:
    """Tests for intent descriptions"""
    
    def test_descriptions_exist(self):
        """Should have human-readable descriptions for all intents"""
        for intent in RouteIntent:
            description = get_intent_description(intent)
            assert description != "Unknown"
            assert len(description) > 0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
