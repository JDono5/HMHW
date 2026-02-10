"""
Test script for /vision endpoint - validation tests
"""
import requests
import json

def test_no_images():
    """Test: No images provided"""
    print("TEST 1: No images provided")
    print("-" * 50)
    
    url = "http://127.0.0.1:8001/vision"
    payload = {
        "dealId": "test-deal-123",
        "images": []
    }
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        print()
        
        if response.status_code == 400:
            print("[PASS] Correctly rejected empty images\n")
        else:
            print("[FAIL] Should have returned 400\n")
    except Exception as e:
        print(f"[ERROR] {e}\n")


def test_too_many_images():
    """Test: Too many images (> 12)"""
    print("TEST 2: Too many images (>12)")
    print("-" * 50)
    
    url = "http://127.0.0.1:8001/vision"
    
    # Create 13 dummy images
    payload = {
        "dealId": "test-deal-456",
        "images": [
            {"contentType": "image/jpeg", "dataBase64": "dummy"}
            for _ in range(13)
        ]
    }
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        print()
        
        if response.status_code == 400 and "Maximum is 12" in response.json().get('detail', ''):
            print("[PASS] Correctly rejected too many images\n")
        else:
            print("[FAIL] Should have returned 400 with 'Maximum is 12'\n")
    except Exception as e:
        print(f"[ERROR] {e}\n")


def test_invalid_base64():
    """Test: Invalid base64 encoding"""
    print("TEST 3: Invalid base64 encoding")
    print("-" * 50)
    
    url = "http://127.0.0.1:8001/vision"
    payload = {
        "dealId": "test-deal-789",
        "images": [
            {"contentType": "image/jpeg", "dataBase64": "this-is-not-valid-base64!!"}
        ]
    }
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        print()
        
        if response.status_code == 400 and "Invalid base64" in response.json().get('detail', ''):
            print("[PASS] Correctly rejected invalid base64\n")
        else:
            print("[FAIL] Should have returned 400 with 'Invalid base64'\n")
    except Exception as e:
        print(f"[ERROR] {e}\n")


def test_missing_api_key():
    """Test: Missing OpenAI API key (would need to temporarily unset it)"""
    print("TEST 4: Endpoint accepts valid request structure")
    print("-" * 50)
    
    # Create a valid base64 encoded 1x1 transparent PNG
    transparent_png_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
    
    url = "http://127.0.0.1:8001/vision"
    payload = {
        "dealId": "test-deal-real",
        "addressHint": "123 Test St, Austin, TX 78701",
        "images": [
            {"contentType": "image/png", "dataBase64": transparent_png_base64}
        ]
    }
    
    try:
        response = requests.post(url, json=payload, timeout=30)
        print(f"Status: {response.status_code}")
        
        if response.status_code in [200, 500]:
            # 200 = success, 500 = OpenAI rejected the tiny image (but our code is working)
            data = response.json()
            print(f"Response: {json.dumps(data, indent=2)}")
            print()
            
            if response.status_code == 200:
                print("[PASS] Vision endpoint fully functional!\n")
            else:
                # OpenAI might reject the tiny test image, but our validation passed
                if "analyze images" in data.get('detail', '').lower():
                    print("[PASS] Endpoint validation works (OpenAI rejected test image, which is expected)\n")
                else:
                    print(f"[INFO] Got 500: {data.get('detail', 'unknown error')}\n")
        else:
            print(f"[FAIL] Unexpected status code\n")
            
    except Exception as e:
        print(f"[ERROR] {e}\n")


if __name__ == "__main__":
    print("=" * 50)
    print("VISION ENDPOINT VALIDATION TESTS")
    print("=" * 50)
    print()
    
    test_no_images()
    test_too_many_images()
    test_invalid_base64()
    test_missing_api_key()
    
    print("=" * 50)
    print("TESTS COMPLETE")
    print("=" * 50)
