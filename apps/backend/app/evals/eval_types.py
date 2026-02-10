"""
Type definitions for evaluation harness
"""
from typing import Optional, List, Dict, Any, Literal
from pydantic import BaseModel, Field


class ExpectedResult(BaseModel):
    """Expected results for a test case"""
    intent: Optional[str] = None
    must_cite: bool = False
    min_citations: int = 0
    skills_used: Optional[bool] = None  # null = don't care
    must_include_any: List[str] = Field(default_factory=list)
    must_include_all: List[str] = Field(default_factory=list)
    must_not_include_any: List[str] = Field(default_factory=list)
    max_tokens_hint: int = 0  # optional, for future use


class GoldenCase(BaseModel):
    """A single golden test case"""
    id: str
    message: str
    deal: Optional[Dict[str, Any]] = None
    request_overrides: Dict[str, Any] = Field(default_factory=dict)
    expected: ExpectedResult
    critical: bool = False


class TestFailure(BaseModel):
    """A test failure detail"""
    check: str
    expected: Any
    actual: Any
    message: str


class CaseResult(BaseModel):
    """Result for a single test case"""
    id: str
    passed: bool
    critical: bool
    failures: List[TestFailure] = Field(default_factory=list)
    debug_summary: Dict[str, Any] = Field(default_factory=dict)
    citations_summary: Dict[str, Any] = Field(default_factory=dict)
    response_time_ms: float = 0.0
    assistant_message: str = ""


class EvalSummary(BaseModel):
    """Overall evaluation summary"""
    total_cases: int
    passed: int
    failed: int
    critical_failed: int
    bible_drift_detected: bool = False
    bible_drift_message: str = ""
    timestamp: str
    dataset_path: str
