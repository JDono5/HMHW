/**
 * Action executor - handles execution of nextActions from chat responses
 */

import type { DealWithVision } from '../types/deal';
import type { DealStage, DealTask } from '@hmhw/shared';
import { appendDealEvent } from './eventLogger';

export interface NextAction {
  id: string;
  label: string;
  intent: string;
  priority: 'HIGH' | 'MED' | 'LOW';
  payload?: Record<string, any>;
}

export interface ExecuteContext {
  selectedDeal: DealWithVision;
  updateDeal: (dealId: string, updates: Partial<DealWithVision>) => Promise<void>;
  appendChatMessage: (message: ChatMessageWithKind) => void;
  getBackendUrl: () => Promise<string>;
}

export interface ChatMessageWithKind {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  kind?: 'text' | 'artifact';
  artifactTitle?: string;
  artifactBody?: string;
  artifactKind?: 'offer_email' | 'call_script' | 'explanation';
}

export interface ExecuteResult {
  ok: boolean;
  userVisibleMessage?: string;
  dealUpdated?: DealWithVision;
}

/**
 * Execute a next action based on its intent
 */
export async function executeNextAction(
  action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  console.log(`[ActionExecutor] Executing action: ${action.intent}`, action);

  try {
    switch (action.intent) {
      case 'set_stage':
        return await handleSetStage(action, ctx);
      
      case 'add_task':
        return await handleAddTask(action, ctx);
      
      case 'remove_task':
        return await handleRemoveTask(action, ctx);
      
      case 'draft_offer_email':
        return await handleDraftOfferEmail(action, ctx);
      
      case 'call_agent_script':
        return await handleCallAgentScript(action, ctx);
      
      case 'run_section8_rent_check':
        return await handleSection8RentCheck(action, ctx);
      
      case 'open_link':
        return await handleOpenLink(action, ctx);
      
      case 'explain_step':
        return await handleExplainStep(action, ctx);
      
      case 'start_training_drill':
        return await handleStartTrainingDrill(action, ctx);
      
      case 'none':
        return await handleNone(action, ctx);
      
      default:
        console.warn(`[ActionExecutor] Unknown intent: ${action.intent}`);
        return {
          ok: false,
          userVisibleMessage: `Unknown action: ${action.intent}`,
        };
    }
  } catch (error) {
    console.error(`[ActionExecutor] Error executing action:`, error);
    return {
      ok: false,
      userVisibleMessage: error instanceof Error ? error.message : 'Action execution failed',
    };
  }
}

/**
 * A) set_stage - Update deal stage
 */
async function handleSetStage(
  action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  const newStage = action.payload?.stage as DealStage;
  
  if (!newStage) {
    return {
      ok: false,
      userVisibleMessage: 'No stage specified in action payload',
    };
  }
  
  // Update deal
  const updatedDeal = { ...ctx.selectedDeal, stage: newStage };
  await ctx.updateDeal(ctx.selectedDeal.dealId, { stage: newStage });
  
  // Log event
  try {
    await appendDealEvent(ctx.selectedDeal.dealId, {
      type: 'STAGE_SET',
      summary: `Stage set to ${newStage}`,
      meta: { stage: newStage },
    });
  } catch (error) {
    console.error('[ActionExecutor] Failed to log STAGE_SET event:', error);
  }
  
  // Append assistant message
  ctx.appendChatMessage({
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    content: `✅ Stage updated to **${newStage}**.`,
    kind: 'text',
  });
  
  return {
    ok: true,
    userVisibleMessage: `Stage updated to ${newStage}`,
    dealUpdated: updatedDeal,
  };
}

/**
 * B) add_task - Add a new task to the deal
 */
async function handleAddTask(
  action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  const title = action.payload?.title as string;
  const priority = (action.payload?.priority as DealTask['priority']) || 'MED';
  
  if (!title) {
    return {
      ok: false,
      userVisibleMessage: 'No task title specified',
    };
  }
  
  // Create new task
  const newTask: DealTask = {
    id: crypto.randomUUID(),
    title,
    status: 'OPEN',
    priority,
  };
  
  // Update deal
  const updatedTasks = [...ctx.selectedDeal.tasks, newTask];
  const updatedDeal = { ...ctx.selectedDeal, tasks: updatedTasks };
  await ctx.updateDeal(ctx.selectedDeal.dealId, { tasks: updatedTasks });
  
  // Log event
  try {
    await appendDealEvent(ctx.selectedDeal.dealId, {
      type: 'TASK_ADDED',
      summary: `Task added: ${title}`,
      meta: { taskId: newTask.id, title, priority },
    });
  } catch (error) {
    console.error('[ActionExecutor] Failed to log TASK_ADDED event:', error);
  }
  
  // Append assistant message
  ctx.appendChatMessage({
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    content: `✅ Added task: **${title}** (${priority})`,
    kind: 'text',
  });
  
  return {
    ok: true,
    userVisibleMessage: `Task added: ${title}`,
    dealUpdated: updatedDeal,
  };
}

/**
 * C) remove_task - Remove task(s) from the deal
 */
async function handleRemoveTask(
  action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  const taskId = action.payload?.taskId as string | undefined;
  const titleContains = action.payload?.titleContains as string | undefined;
  
  if (!taskId && !titleContains) {
    return {
      ok: false,
      userVisibleMessage: 'No taskId or titleContains specified',
    };
  }
  
  // Find and remove task(s)
  let removedTasks: DealTask[] = [];
  let updatedTasks = ctx.selectedDeal.tasks;
  
  if (taskId) {
    // Remove by exact ID
    removedTasks = updatedTasks.filter(t => t.id === taskId);
    updatedTasks = updatedTasks.filter(t => t.id !== taskId);
  } else if (titleContains) {
    // Remove by title fuzzy match (case-insensitive)
    const lowerSearch = titleContains.toLowerCase();
    removedTasks = updatedTasks.filter(t => 
      t.title.toLowerCase().includes(lowerSearch)
    );
    updatedTasks = updatedTasks.filter(t => 
      !t.title.toLowerCase().includes(lowerSearch)
    );
  }
  
  if (removedTasks.length === 0) {
    ctx.appendChatMessage({
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: `❌ No matching task found for: ${taskId || titleContains}`,
      kind: 'text',
    });
    
    return {
      ok: true,
      userVisibleMessage: 'No matching task found',
    };
  }
  
  // Update deal
  const updatedDeal = { ...ctx.selectedDeal, tasks: updatedTasks };
  await ctx.updateDeal(ctx.selectedDeal.dealId, { tasks: updatedTasks });
  
  // Log event for each removed task
  try {
    for (const task of removedTasks) {
      await appendDealEvent(ctx.selectedDeal.dealId, {
        type: 'TASK_REMOVED',
        summary: `Task removed: ${task.title}`,
        meta: { taskId: task.id, title: task.title },
      });
    }
  } catch (error) {
    console.error('[ActionExecutor] Failed to log TASK_REMOVED event:', error);
  }
  
  // Append assistant message
  const taskTitles = removedTasks.map(t => t.title).join(', ');
  ctx.appendChatMessage({
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    content: `✅ Removed task${removedTasks.length > 1 ? 's' : ''}: **${taskTitles}**`,
    kind: 'text',
  });
  
  return {
    ok: true,
    userVisibleMessage: `Removed ${removedTasks.length} task(s)`,
    dealUpdated: updatedDeal,
  };
}

/**
 * D) draft_offer_email - Generate offer email artifact
 */
async function handleDraftOfferEmail(
  _action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  const deal = ctx.selectedDeal;
  const payload = _action.payload || {};
  
  // Extract or use defaults
  const offerPrice = payload.offerPrice || deal.price;
  const inspectionDays = payload.inspectionDays || 10;
  const emd = payload.emd || 1500;
  const closeDays = payload.closeDays || 45;
  
  // Determine financing type
  let financingType = payload.financingType;
  if (!financingType && offerPrice) {
    financingType = offerPrice >= 70000 ? 'DSCR' : 'CASH';
  }
  
  // Generate email
  const subject = `Offer on ${deal.addressFull || 'Property'}`;
  const body = `Hi [Agent Name],

I'm interested in submitting an offer on the property at ${deal.addressFull || '[Address]'}.

Before I draft the formal offer, could you please provide the following information:
• Age of HVAC system
• Age of roof
• Age of water heater
• Any known issues with the property?

**Offer Details:**
• Offer Price: $${offerPrice?.toLocaleString() || '[TBD]'}
• Financing: ${financingType || 'TBD'}
• Inspection Period: ${inspectionDays} business days
• Earnest Money Deposit: $${emd.toLocaleString()} (due day after inspection)
• Closing: ${closeDays} days from acceptance

Please let me know if you have any questions. I'm ready to move quickly on this property.

Best regards,
[Your Name]`;
  
  // Append artifact message
  ctx.appendChatMessage({
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    content: 'Here\'s your offer email draft:',
    kind: 'artifact',
    artifactTitle: subject,
    artifactBody: body,
    artifactKind: 'offer_email',
  });
  
  // Log event
  try {
    await appendDealEvent(ctx.selectedDeal.dealId, {
      type: 'ARTIFACT_CREATED',
      summary: 'Generated offer email',
      meta: { kind: 'offer_email', offerPrice },
    });
  } catch (error) {
    console.error('[ActionExecutor] Failed to log ARTIFACT_CREATED event:', error);
  }
  
  return {
    ok: true,
    userVisibleMessage: 'Offer email draft generated',
  };
}

/**
 * E) call_agent_script - Generate call script artifact
 */
async function handleCallAgentScript(
  _action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  const deal = ctx.selectedDeal;
  
  const script = `📞 **Agent Call Script**

**Opening:**
Hi [Agent Name], this is [Your Name]. I'm calling about the property at ${deal.addressFull || '[Address]'}. Do you have a few minutes to discuss it?

**Questions:**
1. What's the seller's situation/motivation?
2. How long has it been on the market?
3. Have there been any offers?
4. Are there any known issues with the property?
5. What's the age of:
   - HVAC system
   - Roof
   - Water heater

**Contract/DOM:**
- Any issues with the contract or days on market I should know about?
- Is the seller flexible on price or terms?

**Next Steps:**
- I'd like to move forward with an offer. I'll email you the details shortly.
- When would be a good time to schedule a showing/inspection?

**Closing:**
Thanks for your time! I'll follow up with the offer email today.`;
  
  // Append artifact message
  ctx.appendChatMessage({
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    content: 'Here\'s your agent call script:',
    kind: 'artifact',
    artifactTitle: '📞 Agent Call Script',
    artifactBody: script,
    artifactKind: 'call_script',
  });
  
  // Log event
  try {
    await appendDealEvent(ctx.selectedDeal.dealId, {
      type: 'ARTIFACT_CREATED',
      summary: 'Generated agent call script',
      meta: { kind: 'call_script' },
    });
  } catch (error) {
    console.error('[ActionExecutor] Failed to log ARTIFACT_CREATED event:', error);
  }
  
  return {
    ok: true,
    userVisibleMessage: 'Call script generated',
  };
}

/**
 * F) run_section8_rent_check - Open Section 8 rent tool
 */
async function handleSection8RentCheck(
  action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  const deal = ctx.selectedDeal;
  const zip = action.payload?.zip || deal.zip;
  const beds = action.payload?.beds || deal.beds;
  
  if (!zip || !beds) {
    ctx.appendChatMessage({
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: `⚠️ Missing information for rent check. Please provide:\n• ZIP code${!zip ? ' ✗' : ' ✓'}\n• Number of bedrooms${!beds ? ' ✗' : ' ✓'}`,
      kind: 'text',
    });
    
    return {
      ok: false,
      userVisibleMessage: 'Missing ZIP or beds for rent check',
    };
  }
  
  // Open Section 8 rent tool
  const url = 'https://www.section8rent.com/';
  
  try {
    await chrome.tabs.create({ url });
    
    // Append instructions
    ctx.appendChatMessage({
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: `🔍 Opened Section 8 rent check tool.\n\n**Instructions:**\nEnter ZIP code **${zip}** and **${beds} bedrooms**.\n*(Note: Bedrooms matter, bathrooms don't for Section 8 rates)*`,
      kind: 'text',
    });
    
    return {
      ok: true,
      userVisibleMessage: 'Section 8 rent check opened',
    };
  } catch (error) {
    return {
      ok: false,
      userVisibleMessage: 'Failed to open Section 8 rent tool',
    };
  }
}

/**
 * G) open_link - Open URL in new tab
 */
async function handleOpenLink(
  action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  const url = action.payload?.url as string;
  
  if (!url) {
    return {
      ok: false,
      userVisibleMessage: 'No URL specified',
    };
  }
  
  try {
    await chrome.tabs.create({ url });
    
    ctx.appendChatMessage({
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: `🔗 Opened: ${url}`,
      kind: 'text',
    });
    
    return {
      ok: true,
      userVisibleMessage: `Opened: ${url}`,
    };
  } catch (error) {
    return {
      ok: false,
      userVisibleMessage: 'Failed to open link',
    };
  }
}

/**
 * H) explain_step - Provide explanation
 */
async function handleExplainStep(
  action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  const topic = action.payload?.topic as string;
  
  if (!topic) {
    return {
      ok: false,
      userVisibleMessage: 'No topic specified',
    };
  }
  
  // Simple local explanations for common topics
  const explanations: Record<string, string> = {
    'dscr': 'DSCR (Debt Service Coverage Ratio) loans are used for investment properties. They qualify based on the property\'s rental income rather than your personal income. Typically require 20-25% down.',
    'section8': 'Section 8 is a federal housing assistance program. Tenants receive vouchers that pay part of their rent. Check local FMR (Fair Market Rent) rates at HUD.gov to ensure the property meets program requirements.',
    'dom': 'Days on Market (DOM) indicates how long a property has been listed. Higher DOM may signal seller motivation or property issues. Use it as leverage in negotiations.',
    'emd': 'Earnest Money Deposit (EMD) shows your commitment to the purchase. Typically 1-3% of offer price. Held in escrow and applied to down payment at closing.',
  };
  
  const explanation = explanations[topic.toLowerCase()] || 
    `I don't have a specific explanation for "${topic}". You can ask me more questions about it!`;
  
  ctx.appendChatMessage({
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    content: `💡 **${topic}**\n\n${explanation}`,
    kind: 'text',
  });
  
  // Log event
  try {
    await appendDealEvent(ctx.selectedDeal.dealId, {
      type: 'NOTE',
      summary: `Explained: ${topic}`,
      meta: { topic },
    });
  } catch (error) {
    console.error('[ActionExecutor] Failed to log NOTE event:', error);
  }
  
  return {
    ok: true,
    userVisibleMessage: 'Explanation provided',
  };
}

/**
 * I) none - No-op
 */
async function handleNone(
  _action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  ctx.appendChatMessage({
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    content: 'Ok.',
    kind: 'text',
  });
  
  return {
    ok: true,
    userVisibleMessage: 'Action acknowledged',
  };
}

/**
 * J) start_training_drill - Start a training scenario
 */
async function handleStartTrainingDrill(
  action: NextAction,
  ctx: ExecuteContext
): Promise<ExecuteResult> {
  const scenario = action.payload?.scenario as string | undefined;
  const difficulty = action.payload?.difficulty as string | undefined;
  
  console.log('[ActionExecutor] Starting training drill', { scenario, difficulty });
  
  // Note: This action should be handled by App.tsx to set training mode state
  // and trigger an auto-message. For now, append an instruction message.
  
  const scenarioNames: Record<string, string> = {
    'call_agent': 'Agent Call Roleplay',
    'offer_email': 'Offer Email Review',
    'seller_finance_pitch': 'Seller Finance Pitch',
    'sub2_objections': 'Subject-To Objections',
    'fixflip_lowball': 'Fix & Flip Lowball Negotiation',
  };
  
  const scenarioName = scenarioNames[scenario || ''] || 'Training Drill';
  
  ctx.appendChatMessage({
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    content: `🎭 Starting ${scenarioName}! I'll roleplay as the other party. Type your response, and I'll react realistically. Say "grade me" when ready for feedback.`,
    kind: 'text',
  });
  
  // Store training state in extension (requires App.tsx to expose this)
  // For now, just log and return
  
  return {
    ok: true,
    userVisibleMessage: `Training drill started: ${scenarioName}`,
  };
}

/**
 * Merge dealPatch into selectedDeal safely
 */
export function mergeDealPatch(
  deal: DealWithVision,
  patch: Partial<DealWithVision>
): DealWithVision {
  const merged = { ...deal };
  
  // Merge primitive fields
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) {
      if (key === 'tasks' && Array.isArray(value)) {
        // Replace tasks array completely if present
        merged.tasks = value as DealTask[];
      } else if (key === 'stopSigns' && Array.isArray(value)) {
        // Replace stopSigns array completely if present
        merged.stopSigns = value as any[];
      } else {
        // Shallow merge for other fields
        (merged as any)[key] = value;
      }
    }
  }
  
  return merged;
}
