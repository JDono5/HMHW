"""
OpenAI client module - handles all OpenAI API interactions
"""
import json
import base64
import logging
from typing import Optional
from openai import OpenAI

logger = logging.getLogger(__name__)


def generate_chat_response(
    system_prompt: str,
    user_prompt: str,
    model: str,
    api_key: str
) -> dict:
    """
    Generate a chat response using OpenAI API
    
    Args:
        system_prompt: System instructions
        user_prompt: User's message/query
        model: OpenAI model to use
        api_key: OpenAI API key
        
    Returns:
        Dict with parsed JSON response
        
    Raises:
        Exception: If API call or JSON parsing fails after retry
    """
    client = OpenAI(api_key=api_key)
    
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt}
    ]
    
    # First attempt
    try:
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            response_format={"type": "json_object"},
            store=False
        )
        
        output_text = response.choices[0].message.content
        logger.info(f"OpenAI response received: {len(output_text)} chars")
        
        # Parse and validate JSON
        result = json.loads(output_text)
        return result
        
    except json.JSONDecodeError as e:
        logger.warning(f"JSON parse failed on first attempt: {e}")
        
        # Retry with explicit JSON instruction
        messages.append({
            "role": "system",
            "content": "Return ONLY valid JSON matching the schema exactly. No markdown, no explanations."
        })
        
        try:
            response = client.chat.completions.create(
                model=model,
                messages=messages,
                response_format={"type": "json_object"},
                store=False
            )
            
            output_text = response.choices[0].message.content
            result = json.loads(output_text)
            logger.info("JSON parsing succeeded on retry")
            return result
            
        except Exception as retry_error:
            logger.error(f"Retry failed: {retry_error}")
            raise Exception(f"Failed to get valid JSON response after retry: {retry_error}")
    
    except Exception as e:
        logger.error(f"OpenAI API call failed: {e}")
        raise


def generate_vision_response(
    system_prompt: str,
    user_prompt: str,
    images: list[dict],
    model: str,
    api_key: str
) -> dict:
    """
    Generate a vision response using OpenAI API with image analysis
    
    Args:
        system_prompt: System instructions
        user_prompt: User's message/query
        images: List of dicts with contentType and dataBase64
        model: OpenAI model to use (should support vision)
        api_key: OpenAI API key
        
    Returns:
        Dict with parsed JSON response
        
    Raises:
        Exception: If API call or JSON parsing fails after retry
    """
    client = OpenAI(api_key=api_key)
    
    # Build message content with text + images
    content = [
        {"type": "text", "text": user_prompt}
    ]
    
    # Add images to content
    for img in images:
        content.append({
            "type": "image_url",
            "image_url": {
                "url": f"data:{img['contentType']};base64,{img['dataBase64']}"
            }
        })
    
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": content}
    ]
    
    # First attempt
    try:
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            response_format={"type": "json_object"},
            store=False
        )
        
        output_text = response.choices[0].message.content
        
        if not output_text:
            raise Exception("OpenAI returned empty response. The image may be invalid or too small.")
        
        logger.info(f"OpenAI vision response received: {len(output_text)} chars")
        
        # Parse and validate JSON
        result = json.loads(output_text)
        return result
        
    except json.JSONDecodeError as e:
        logger.warning(f"JSON parse failed on first attempt: {e}")
        
        # Retry with explicit JSON instruction
        messages.append({
            "role": "system",
            "content": "Return ONLY valid JSON matching the schema exactly. No markdown, no explanations."
        })
        
        try:
            response = client.chat.completions.create(
                model=model,
                messages=messages,
                response_format={"type": "json_object"},
                store=False
            )
            
            output_text = response.choices[0].message.content
            
            if not output_text:
                raise Exception("OpenAI returned empty response on retry.")
            
            result = json.loads(output_text)
            logger.info("JSON parsing succeeded on retry")
            return result
            
        except Exception as retry_error:
            logger.error(f"Retry failed: {retry_error}")
            raise Exception(f"Failed to get valid JSON response after retry: {retry_error}")
    
    except Exception as e:
        logger.error(f"OpenAI vision API call failed: {e}")
        raise
