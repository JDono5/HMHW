"""
HMHW Coach Backend - FastAPI application with OpenAI integration
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import logging

from app.settings import settings
from app.models import (
    HealthResponse, 
    ChatRequest, 
    ChatResponse,
    VisionRequest,
    VisionResponse
)
from app.openai_client import generate_chat_response, generate_vision_response
from app.prompts import (
    build_system_prompt, 
    build_user_prompt, 
    compute_missing_fields,
    build_vision_system_prompt,
    build_vision_user_prompt
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="HMHW Coach Backend",
    description="Backend API for HMHW Coach Chrome Extension",
    version="0.1.0"
)

# CORS configuration
if settings.allowed_origins == "*":
    origins = ["*"]
else:
    origins = settings.allowed_origins.split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """Log startup information"""
    logger.info("============================================================")
    logger.info("HMHW Coach Backend Started")
    logger.info("============================================================")
    logger.info(f"API Docs: http://127.0.0.1:8001/docs")
    logger.info(f"Health Check: http://127.0.0.1:8001/health")
    logger.info("============================================================")
    
    if not settings.openai_api_key:
        logger.warning("[WARN] OPENAI_API_KEY not set - /chat will not work")
    else:
        logger.info("[OK] OPENAI_API_KEY is configured")
    
    logger.info(f"[INFO] OpenAI Model: {settings.openai_model}")
    logger.info(f"[INFO] Dev Mode: {settings.dev_mode}")
    logger.info("============================================================")


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return HealthResponse(
        ok=True,
        service="hmhw_coach_backend",
        version="0.1.0"
    )


@app.get("/rag/health")
async def rag_health():
    """
    RAG system health check - verifies Qdrant connection and collection status
    """
    from app.rag.qdrant_store import qdrant_health_check, get_collection_info
    
    qdrant_ok = qdrant_health_check()
    
    result = {
        "qdrant_ok": qdrant_ok,
        "qdrant_url": settings.qdrant_url,
        "collection_name": settings.qdrant_collection,
    }
    
    if qdrant_ok:
        collection_info = get_collection_info()
        if collection_info:
            result["collection_exists"] = True
            result["collection_info"] = collection_info
        else:
            result["collection_exists"] = False
    
    return result


@app.get("/rag/search")
async def rag_search(
    q: str,
    k: int = None,
    min_score: float = None,
    include_text: bool = False
):
    """
    RAG semantic search endpoint
    
    Args:
        q: Search query string
        k: Number of results to return (default from settings)
        min_score: Minimum similarity score threshold (default from settings)
        include_text: Include full text in response (default False, only preview)
    
    Returns:
        Search results with scores and metadata
    """
    from app.rag.retrieval import retrieve_context
    
    if not q or not q.strip():
        raise HTTPException(
            status_code=400,
            detail="Query parameter 'q' is required and cannot be empty"
        )
    
    # Use defaults from settings if not provided
    k = k or settings.rag_top_k
    min_score = min_score if min_score is not None else settings.rag_score_threshold
    
    try:
        # Retrieve matching chunks
        results = retrieve_context(
            query=q,
            top_k=k,
            min_score=min_score
        )
        
        # Format response
        formatted_results = []
        for result in results:
            formatted = {
                "score": round(result["score"], 3),
                "chunk_id": result["chunk_id"],
                "section_path": result["section_path"],
                "tags": result["tags"],
                "char_len": result["char_len"],
                "source_doc": result["source_doc"],
            }
            
            # Include text based on include_text flag
            if include_text:
                formatted["text"] = result["text"]
            else:
                # Preview only (first 400 chars)
                text = result["text"]
                preview = text[:400]
                if len(text) > 400:
                    preview += "..."
                formatted["text_preview"] = preview
            
            formatted_results.append(formatted)
        
        return {
            "q": q,
            "k": k,
            "min_score": min_score,
            "results": formatted_results
        }
        
    except Exception as e:
        logger.error(f"RAG search error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Search failed: {str(e)}"
        )


@app.get("/rag/chunk/{chunk_id}")
async def get_chunk(chunk_id: str):
    """
    Fetch a specific chunk by ID (DEV MODE ONLY)
    
    Used for debugging RAG retrievals.
    
    Args:
        chunk_id: Chunk ID (e.g., "chunk_abc123")
    
    Returns:
        Full chunk with metadata
    """
    # Only allow in dev mode
    if not settings.dev_mode:
        raise HTTPException(
            status_code=404,
            detail="This endpoint is only available in development mode"
        )
    
    from app.rag.qdrant_store import get_qdrant_client
    from app.rag.embed_and_upsert import chunk_id_to_uuid
    
    try:
        client = get_qdrant_client()
        
        # Convert chunk_id to UUID
        point_id = chunk_id_to_uuid(chunk_id)
        
        # Retrieve from Qdrant
        points = client.retrieve(
            collection_name=settings.qdrant_collection,
            ids=[point_id],
            with_payload=True,
            with_vectors=False
        )
        
        if not points:
            raise HTTPException(
                status_code=404,
                detail=f"Chunk not found: {chunk_id}"
            )
        
        point = points[0]
        
        return {
            "chunk_id": chunk_id,
            "qdrant_point_id": point_id,
            "payload": point.payload
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to fetch chunk {chunk_id}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch chunk: {str(e)}"
        )


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Chat endpoint - processes user messages with OpenAI and returns structured responses
    
    Features:
    - Intent routing for workflow-specific guidance
    - RAG (Retrieval Augmented Generation) with Bible context
    - Skills Pack for targeted prompts
    - Training Mode for roleplay and grading
    
    Requires OPENAI_API_KEY to be set in environment
    """
    from app.rag.prompt_injector import should_use_rag, build_rag_context
    from app.rag.router import route_intent, get_intent_tags, get_intent_description
    from app.prompts.skills_pack import get_skills_for_intent
    
    # Check API key
    if not settings.openai_api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY is not configured. Please set it in the .env file."
        )
    
    try:
        # Compute missing fields
        missing_fields = compute_missing_fields(request.deal)
        
        # Route intent
        intent = route_intent(request.message, request.deal)
        intent_description = get_intent_description(intent)
        boost_tags = get_intent_tags(intent)
        
        logger.info(f"Intent: {intent.value} ({intent_description})")
        
        # Determine if RAG should be used
        use_rag = should_use_rag(request)
        rag_context = ""
        citations = []
        rag_chunks_count = 0
        rag_chars = 0
        
        if use_rag:
            # Build RAG context with intent-based boosting
            rag_context, citations = build_rag_context(
                query=request.message,
                max_chunks=settings.rag_top_k,
                max_chars=settings.rag_max_context_chars,
                intent=intent.value,
                boost_tags=boost_tags
            )
            
            rag_chunks_count = len(citations)
            rag_chars = len(rag_context)
            
            logger.info(
                f"RAG: Injecting {rag_chunks_count} chunks, {rag_chars} chars"
            )
        
        # Get skills block for intent
        skills_block = get_skills_for_intent(intent.value)
        
        # Build system prompt
        include_rag_instruction = use_rag
        include_training_instruction = request.trainingMode
        
        system_prompt = build_system_prompt(
            include_rag_instruction=include_rag_instruction,
            training_mode=include_training_instruction,
            training_scenario=request.trainingScenario
        )
        
        # Build user prompt (different for training mode)
        if request.trainingMode:
            from app.prompts import build_training_user_prompt
            user_prompt_base = build_training_user_prompt(request, request.trainingScenario)
        else:
            user_prompt_base = build_user_prompt(request, missing_fields)
        
        # Assemble prompt with skills + RAG + user message
        prompt_parts = []
        
        if skills_block:
            prompt_parts.append(skills_block)
            logger.info(f"Skills: Injected {len(skills_block)} chars for {intent.value}")
        
        if rag_context:
            prompt_parts.append(rag_context)
        
        prompt_parts.append(user_prompt_base)
        
        user_prompt = "\n\n".join(prompt_parts)
        
        logger.info(f"Processing chat request: {request.message[:50]}...")
        if request.trainingMode:
            logger.info(f"Training: Mode enabled, scenario={request.trainingScenario}")
        
        # Call OpenAI
        result = generate_chat_response(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=settings.openai_model,
            api_key=settings.openai_api_key
        )
        
        # Validate and convert to ChatResponse
        chat_response = ChatResponse(**result)
        
        # Attach citations from RAG
        chat_response.citations = citations
        
        # Set mode based on training
        if request.trainingMode:
            chat_response.mode = "trainer"
        
        # Add debug info in dev mode
        if settings.dev_mode:
            chat_response.debug = {
                "missing_fields": missing_fields,
                "model": settings.openai_model,
                "prompt_length": len(user_prompt),
                "intent": intent.value,
                "intent_description": intent_description,
                "boost_tags": boost_tags,
                "rag_used": use_rag,
                "rag_chunks": rag_chunks_count,
                "rag_chars": rag_chars,
                "skills_used": bool(skills_block),
                "skills_chars": len(skills_block) if skills_block else 0,
                "training_mode": request.trainingMode,
            }
        
        logger.info(
            f"Chat response generated: {len(chat_response.nextActions)} actions, "
            f"{len(chat_response.citations)} citations, "
            f"training={request.trainingMode}"
        )
        
        return chat_response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Chat endpoint error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate response: {str(e)}"
        )


@app.post("/vision", response_model=VisionResponse)
async def vision(request: VisionRequest):
    """
    Vision endpoint - analyzes property photos and returns rehab assessment
    
    Requires OPENAI_API_KEY to be set in environment
    """
    # Check API key
    if not settings.openai_api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY is not configured. Please set it in the .env file."
        )
    
    # Validate images
    if not request.images:
        raise HTTPException(
            status_code=400,
            detail="No images provided. At least 1 image is required."
        )
    
    if len(request.images) > 12:
        raise HTTPException(
            status_code=400,
            detail=f"Too many images ({len(request.images)}). Maximum is 12."
        )
    
    # Validate base64 encoding
    import base64
    try:
        for idx, img in enumerate(request.images):
            # Test decode to ensure valid base64
            base64.b64decode(img.dataBase64)
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid base64 encoding in image {idx}: {str(e)}"
        )
    
    try:
        # Build prompts
        system_prompt = build_vision_system_prompt()
        user_prompt = build_vision_user_prompt(request.addressHint)
        
        logger.info(f"Processing vision request: {len(request.images)} images for deal {request.dealId}")
        
        # Convert images to dict format for OpenAI client
        images = [
            {
                "contentType": img.contentType,
                "dataBase64": img.dataBase64
            }
            for img in request.images
        ]
        
        # Call OpenAI with vision
        result = generate_vision_response(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            images=images,
            model=settings.openai_model,
            api_key=settings.openai_api_key
        )
        
        # Validate and convert to VisionResponse
        vision_response = VisionResponse(**result)
        
        logger.info(f"Vision response generated: {vision_response.rehabBucket} with {len(vision_response.flags)} flags")
        
        return vision_response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Vision endpoint error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze images: {str(e)}"
        )
