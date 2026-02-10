"""
Tests for RAG integration (prompt injection and classification)
"""
import pytest
from app.models import ChatRequest
from app.rag.prompt_injector import should_use_rag, build_rag_context
from unittest.mock import patch, Mock


class TestShouldUseRAG:
    """Tests for RAG decision logic"""
    
    def test_use_rag_with_deal_context(self):
        """Should use RAG when deal is present"""
        req = ChatRequest(
            message="What should I do?",
            deal={"dealId": "test", "price": 100000}
        )
        assert should_use_rag(req) is True
    
    def test_use_rag_with_hmhw_keywords(self):
        """Should use RAG for HMHW-specific keywords"""
        test_cases = [
            "What is EMD?",
            "How do I calculate MAO?",
            "Tell me about Section 8",
            "What's the wholesale process?",
            "Show me the offer email template",
            "What is DSCR financing?",
            "How does seller financing work?",
            "What is subject to?",
        ]
        
        for message in test_cases:
            req = ChatRequest(message=message)
            assert should_use_rag(req) is True, f"Failed for: {message}"
    
    def test_use_rag_with_questions(self):
        """Should use RAG for substantive questions"""
        test_cases = [
            "How do I submit a deal?",
            "What should I include in the offer?",
            "When do I pay earnest money?",
            "Where should I look for deals?",
            "Why do we use DSCR loans?",
            "Can I wholesale in Texas?",
            "Should I do a cash offer?",
        ]
        
        for message in test_cases:
            req = ChatRequest(message=message)
            assert should_use_rag(req) is True, f"Failed for: {message}"
    
    def test_skip_rag_for_small_talk(self):
        """Should skip RAG for small talk"""
        test_cases = [
            "hello",
            "thanks",
            "ok",
            "yes",
            "no",
        ]
        
        for message in test_cases:
            req = ChatRequest(message=message)
            assert should_use_rag(req) is False, f"Failed for: {message}"
    
    def test_skip_rag_for_very_short_messages(self):
        """Should skip RAG for very short messages (<3 words)"""
        req = ChatRequest(message="Got it")
        assert should_use_rag(req) is False
    
    def test_use_rag_by_default_for_substantive_messages(self):
        """Should use RAG by default for longer messages (safety)"""
        req = ChatRequest(message="Tell me more about this")
        assert should_use_rag(req) is True


class TestBuildRAGContext:
    """Tests for RAG context building"""
    
    @patch('app.rag.prompt_injector.retrieve_context')
    def test_build_context_with_chunks(self, mock_retrieve):
        """Should build formatted context with citations"""
        # Mock retrieved chunks
        mock_retrieve.return_value = [
            {
                'chunk_id': 'chunk_1',
                'section_path': 'Terminology > EMD',
                'text': 'EMD stands for Earnest Money Deposit.',
                'score': 0.85,
            },
            {
                'chunk_id': 'chunk_2',
                'section_path': 'Process > Offer',
                'text': 'EMD is typically due 1 day after inspection period.',
                'score': 0.75,
            }
        ]
        
        context, citations = build_rag_context("What is EMD?", max_chunks=2)
        
        # Verify citations
        assert len(citations) == 2
        assert citations[0].chunk_id == 'chunk_1'
        assert citations[0].section_path == 'Terminology > EMD'
        assert citations[0].score == 0.85
        
        # Verify context format
        assert "HMHW METHOD BIBLE SOURCES" in context
        assert "END SOURCES" in context
        assert "chunk_1" in context
        assert "EMD stands for Earnest Money" in context
        assert "relevance: 0.85" in context
    
    @patch('app.rag.prompt_injector.retrieve_context')
    def test_build_context_respects_char_limit(self, mock_retrieve):
        """Should trim context to max_chars"""
        # Mock a long chunk
        long_text = "A" * 5000
        mock_retrieve.return_value = [
            {
                'chunk_id': 'chunk_1',
                'section_path': 'Section',
                'text': long_text,
                'score': 0.9,
            },
            {
                'chunk_id': 'chunk_2',
                'section_path': 'Section 2',
                'text': long_text,
                'score': 0.8,
            }
        ]
        
        context, citations = build_rag_context(
            "test query",
            max_chunks=2,
            max_chars=1000  # Small limit
        )
        
        # Should not exceed limit
        assert len(context) <= 1000
        
        # Should have included fewer chunks due to limit
        assert len(citations) <= 1
    
    @patch('app.rag.prompt_injector.retrieve_context')
    def test_build_context_empty_results(self, mock_retrieve):
        """Should handle no results gracefully"""
        mock_retrieve.return_value = []
        
        context, citations = build_rag_context("unknown query")
        
        assert context == ""
        assert citations == []
    
    @patch('app.rag.prompt_injector.retrieve_context')
    def test_build_context_handles_errors(self, mock_retrieve):
        """Should gracefully degrade on errors"""
        mock_retrieve.side_effect = Exception("Qdrant error")
        
        context, citations = build_rag_context("test query")
        
        # Should return empty on error (graceful degradation)
        assert context == ""
        assert citations == []


class TestRAGKeywordMatching:
    """Tests for keyword matching logic"""
    
    def test_matches_deal_terms(self):
        """Should match common deal terms"""
        keywords = [
            "emd", "arv", "mao", "dscr", "contract", "offer",
            "wholesale", "assignment", "seller", "buyer"
        ]
        
        for keyword in keywords:
            req = ChatRequest(message=f"Tell me about {keyword}")
            assert should_use_rag(req) is True, f"Failed for: {keyword}"
    
    def test_matches_strategy_keywords(self):
        """Should match strategy keywords"""
        strategies = [
            "section 8", "fix and flip", "seller financing",
            "subject to", "creative finance"
        ]
        
        for strategy in strategies:
            req = ChatRequest(message=f"How does {strategy} work?")
            assert should_use_rag(req) is True, f"Failed for: {strategy}"
    
    def test_case_insensitive_matching(self):
        """Should match keywords case-insensitively"""
        req1 = ChatRequest(message="What is EMD?")
        req2 = ChatRequest(message="what is emd?")
        req3 = ChatRequest(message="WHAT IS EMD?")
        
        assert should_use_rag(req1) is True
        assert should_use_rag(req2) is True
        assert should_use_rag(req3) is True


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
