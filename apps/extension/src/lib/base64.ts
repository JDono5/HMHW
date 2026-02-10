/**
 * Base64 encoding utilities for blob/file conversion
 */

/**
 * Convert a Blob to base64 string (without data: prefix)
 * @param blob - The blob to convert
 * @returns Promise resolving to base64 string (no prefix)
 */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onloadend = () => {
      const result = reader.result as string;
      
      // Strip the "data:image/jpeg;base64," prefix if present
      const base64 = result.includes(',') 
        ? result.split(',')[1] 
        : result;
      
      resolve(base64);
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read blob as base64'));
    };
    
    reader.readAsDataURL(blob);
  });
}
