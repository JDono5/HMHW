// ============================================================================
// DEAL TYPES
// ============================================================================

export type DealStage =
  | "SOURCING"
  | "NUMBERS"
  | "AGENT_CALL"
  | "OFFER_DRAFT"
  | "OFFER_SENT"
  | "UNDER_CONTRACT"
  | "SUBMIT"
  | "DISPO";

export type TaskStatus = "OPEN" | "DONE";
export type TaskPriority = "LOW" | "MED" | "HIGH";

export interface DealTask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
}

export type StopSignSeverity = "WARN" | "BLOCK";

export interface StopSign {
  code: string;
  message: string;
  severity: StopSignSeverity;
}

export interface DealMedia {
  heroImageUrl?: string;
  thumbnailUrls: string[];
}

export interface Deal {
  dealId: string;
  source: "Zillow";
  sourceUrl: string;
  capturedAt: string; // ISO timestamp
  addressFull?: string;
  city?: string;
  state?: string;
  zip?: string;
  price?: number;
  beds?: number;
  baths?: number;
  sqft?: number;
  propertyType?: string;
  yearBuilt?: number;
  descriptionText?: string;
  daysOnZillow?: number;
  factsFeaturesText?: string;
  media?: DealMedia;
  stage: DealStage;
  tasks: DealTask[];
  stopSigns: StopSign[];
}

// ============================================================================
// CHAT TYPES
// ============================================================================

export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export type TrainingScenario =
  | "call_agent"
  | "offer_email"
  | "seller_finance_pitch"
  | "sub2_objections"
  | "fixflip_lowball";

export interface ChatRequest {
  dealId?: string;
  activeUrl?: string;
  message: string;
  deal?: Deal;
  messages?: ChatMessage[];
  trainingMode?: boolean;
  trainingScenario?: TrainingScenario;
}

export type NextActionIntent =
  | "draft_offer_email"
  | "call_agent_script"
  | "run_section8_rent_check"
  | "set_stage"
  | "add_task"
  | "remove_task"
  | "open_link"
  | "explain_step"
  | "start_training_drill"
  | "none";

export interface NextAction {
  id: string;
  label: string;
  intent: NextActionIntent;
  priority: "HIGH" | "MED" | "LOW";
  payload?: Record<string, any>;
}

export interface Citation {
  chunk_id: string;
  section_path?: string;
  score?: number;
}

export interface TrainingResult {
  score: number;  // 0-100
  strengths: string[];
  misses: string[];
  better_lines: string[];
  next_drill: string;
}

export interface ChatResponse {
  assistantMessage: string;
  mode?: "coach" | "copilot" | "trainer";
  nextActions?: NextAction[];
  dealPatch?: Partial<Deal>;
  citations?: Citation[];
  warnings?: string[];
  training?: TrainingResult;
  debug?: Record<string, any>;
}

// ============================================================================
// VISION TYPES
// ============================================================================

export type VisionFlagSeverity = "LOW" | "MED" | "HIGH";
export type VisionFlagConfidence = "LOW" | "MED" | "HIGH";

export interface VisionImage {
  contentType: string;
  dataBase64: string;
}

export interface VisionFlag {
  category: string;
  severity: VisionFlagSeverity;
  confidence: VisionFlagConfidence;
  evidence: string;
  imageIndex?: number;
}

export type RehabBucket = "COSMETIC" | "LIGHT" | "MODERATE" | "HEAVY";

export interface VisionRequest {
  dealId: string;
  images: VisionImage[];
  addressHint?: string;
}

export interface VisionResponse {
  rehabBucket: RehabBucket;
  flags: VisionFlag[];
  warnings?: string[];
}

