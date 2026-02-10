/**
 * Local type extensions for the extension
 * Extends shared types with extension-specific fields
 */

import type { Deal as BaseDeal } from '@hmhw/shared';

/**
 * Timeline event types
 */
export type DealEventType = 
  | 'CAPTURED'
  | 'EXTRACTED'
  | 'IMAGES_CACHED'
  | 'VISION_ANALYZED'
  | 'STAGE_SET'
  | 'TASK_ADDED'
  | 'TASK_DONE'
  | 'TASK_REMOVED'
  | 'ARTIFACT_CREATED'
  | 'NOTE';

/**
 * Timeline event
 */
export interface DealEvent {
  id: string;
  ts: string; // ISO timestamp
  type: DealEventType;
  summary: string;
  meta?: any; // Optional structured details
}

/**
 * Vision analysis result stored on a deal
 */
export interface DealVision {
  rehabBucket: 'COSMETIC' | 'LIGHT' | 'MODERATE' | 'HEAVY';
  flags: Array<{
    category: string;
    severity: 'LOW' | 'MED' | 'HIGH';
    confidence: 'LOW' | 'MED' | 'HIGH';
    evidence: string;
    imageUrl?: string;
  }>;
  warnings?: string[];
  analyzedAt: string;
}

/**
 * Extended Deal type with vision field and timeline
 */
export interface DealWithVision extends BaseDeal {
  vision?: DealVision;
  timeline?: DealEvent[];
}
