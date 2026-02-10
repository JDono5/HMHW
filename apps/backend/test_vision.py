"""
Quick test script for /vision endpoint
"""
import requests
import base64
import json

# Create a tiny 1x1 red pixel JPEG for testing
# This is a valid JPEG file encoded as base64
TINY_JPEG_BASE64 = "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k="

def test_vision_endpoint():
    url = "http://127.0.0.1:8001/vision"
    
    payload = {
        "dealId": "test-deal-123",
        "addressHint": "123 Test St, Austin, TX 78701",
        "images": [
            {
                "contentType": "image/jpeg",
                "dataBase64": TINY_JPEG_BASE64
            }
        ]
    }
    
    print("Sending vision request...")
    print(f"  Deal ID: {payload['dealId']}")
    print(f"  Address: {payload['addressHint']}")
    print(f"  Images: {len(payload['images'])}")
    print()
    
    try:
        response = requests.post(url, json=payload, timeout=30)
        
        print(f"Response Status: {response.status_code}")
        print()
        
        if response.status_code == 200:
            data = response.json()
            print("✅ SUCCESS!")
            print()
            print(json.dumps(data, indent=2))
        else:
            print("❌ ERROR!")
            print(response.text)
            
    except Exception as e:
        print(f"❌ Request failed: {e}")

if __name__ == "__main__":
    test_vision_endpoint()
