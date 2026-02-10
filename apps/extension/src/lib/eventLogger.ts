/**
 * Event logger - centralized timeline event logging for deals
 */

import type { DealEvent, DealEventType, DealWithVision } from '../types/deal';
import * as dealsDb from '../storage/dealsDb';

const MAX_TIMELINE_EVENTS = 150;

/**
 * Append an event to a deal's timeline
 * @param dealId - The deal ID
 * @param event - The event to append (without id and ts)
 * @returns Updated deal with the new event
 */
export async function appendDealEvent(
  dealId: string,
  event: Omit<DealEvent, 'id' | 'ts'>
): Promise<DealWithVision> {
  console.log(`[EventLogger] Appending event to deal ${dealId}:`, event);
  
  // Load current deal
  const baseDeal = await dealsDb.getDeal(dealId);
  
  if (!baseDeal) {
    throw new Error(`Deal ${dealId} not found`);
  }
  
  // Cast to DealWithVision
  const deal = baseDeal as DealWithVision;
  
  // Create full event with id and timestamp
  const fullEvent: DealEvent = {
    id: crypto.randomUUID(),
    ts: new Date().toISOString(),
    type: event.type,
    summary: event.summary,
    meta: event.meta,
  };
  
  // Append to timeline (create if doesn't exist)
  const timeline = deal.timeline || [];
  timeline.push(fullEvent);
  
  // Trim to last MAX_TIMELINE_EVENTS
  const trimmedTimeline = timeline.slice(-MAX_TIMELINE_EVENTS);
  
  // Update deal
  const updatedDeal: DealWithVision = {
    ...deal,
    timeline: trimmedTimeline,
  };
  
  await dealsDb.updateDeal(dealId, updatedDeal);
  
  console.log(`[EventLogger] Event appended. Timeline now has ${trimmedTimeline.length} events.`);
  
  return updatedDeal;
}

/**
 * Helper to get the last event from a deal's timeline
 */
export function getLastEvent(deal: DealWithVision): DealEvent | undefined {
  if (!deal.timeline || deal.timeline.length === 0) {
    return undefined;
  }
  return deal.timeline[deal.timeline.length - 1];
}

/**
 * Helper to format relative time from timestamp
 */
export function formatRelativeTime(isoTimestamp: string): string {
  const now = new Date();
  const then = new Date(isoTimestamp);
  const diffMs = now.getTime() - then.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  
  if (diffSec < 60) {
    return 'just now';
  } else if (diffMin < 60) {
    return `${diffMin}m ago`;
  } else if (diffHour < 24) {
    return `${diffHour}h ago`;
  } else if (diffDay === 1) {
    return 'yesterday';
  } else if (diffDay < 7) {
    return `${diffDay}d ago`;
  } else {
    return then.toLocaleDateString();
  }
}

/**
 * Event type display names
 */
export const EVENT_TYPE_LABELS: Record<DealEventType, string> = {
  CAPTURED: '📥 Captured',
  EXTRACTED: '🔍 Extracted',
  IMAGES_CACHED: '🖼️ Images Cached',
  VISION_ANALYZED: '👁️ Vision Analyzed',
  STAGE_SET: '📊 Stage Changed',
  TASK_ADDED: '✅ Task Added',
  TASK_DONE: '✓ Task Done',
  TASK_REMOVED: '✗ Task Removed',
  ARTIFACT_CREATED: '📄 Artifact Created',
  NOTE: '📝 Note',
};
