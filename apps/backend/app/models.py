"""
Pydantic models for API requests and responses
"""
from pydantic import BaseModel, Field
from typing import Optional, Literal, Any
from enum import Enum


# Chat Models
class ChatMessage(BaseModel):
    """Single chat message"""
    role: Literal["user", "assistant", "system"]
    content: str


class ChatRequest(BaseModel):
    """Request to /chat endpoint"""
    message: str
    activeUrl: Optional[str] = None
    messages: Optional[list[ChatMessage]] = None
    deal: Optional[dict] = None
    deals: Optional[list[dict]] = None
    trainingMode: bool = False
    trainingScenario: Optional[Literal[
        "call_agent",
        "offer_email",
        "seller_finance_pitch",
        "sub2_objections",
        "fixflip_lowball"
    ]] = None


# Response Models
class NextAction(BaseModel):
    """Suggested next action for the user"""
    id: str
    label: str
    intent: Literal[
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
    ]
    priority: Literal["HIGH", "MED", "LOW"]
    payload: Optional[dict] = None


class Citation(BaseModel):
    """A source citation from the HMHW Method Bible"""
    chunk_id: str
    section_path: Optional[str] = None
    score: Optional[float] = None


class TrainingResult(BaseModel):
    """Training mode scorecard"""
    score: int  # 0-100
    strengths: list[str] = Field(default_factory=list)
    misses: list[str] = Field(default_factory=list)
    better_lines: list[str] = Field(default_factory=list)
    next_drill: str = ""


class ChatResponse(BaseModel):
    """Response from /chat endpoint"""
    assistantMessage: str
    mode: Literal["coach", "copilot", "trainer"] = "coach"
    nextActions: list[NextAction] = Field(default_factory=list)
    dealPatch: Optional[dict] = None
    citations: list[Citation] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    training: Optional[TrainingResult] = None
    debug: Optional[dict] = None


# Vision Models
class VisionImage(BaseModel):
    """Single image for vision analysis"""
    contentType: str  # e.g., "image/jpeg"
    dataBase64: str   # base64-encoded image bytes (NO data: prefix)


class VisionRequest(BaseModel):
    """Request to /vision endpoint"""
    dealId: str
    images: list[VisionImage]  # up to 12 thumbnails
    addressHint: Optional[str] = None


class VisionFlag(BaseModel):
    """A single flag/observation from vision analysis"""
    category: str
    severity: Literal["LOW", "MED", "HIGH"]
    confidence: Literal["LOW", "MED", "HIGH"]
    evidence: str
    imageIndex: Optional[int] = None


class VisionResponse(BaseModel):
    """Response from /vision endpoint"""
    rehabBucket: Literal["COSMETIC", "LIGHT", "MODERATE", "HEAVY"]
    flags: list[VisionFlag] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


# Health Check
class HealthResponse(BaseModel):
    """Response from /health endpoint"""
    ok: bool
    service: str
    version: str
