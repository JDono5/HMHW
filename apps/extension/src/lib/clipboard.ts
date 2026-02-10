/**
 * Clipboard utilities for copying text to clipboard
 */

/**
 * Copy text to clipboard using navigator.clipboard API
 * @param text - The text to copy
 * @returns Promise that resolves when copy is successful
 */
export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    console.log('[Clipboard] Text copied successfully');
  } catch (error) {
    console.error('[Clipboard] Failed to copy text:', error);
    throw new Error('Failed to copy to clipboard');
  }
}
