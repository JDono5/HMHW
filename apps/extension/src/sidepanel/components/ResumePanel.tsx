/**
 * ResumePanel - shows suggested next steps and last activity
 */

import React from 'react';
import type { DealWithVision } from '../../types/deal';
import type { NextAction } from '../../lib/actionExecutor';
import { getLastEvent, formatRelativeTime } from '../../lib/eventLogger';

interface ResumePanelProps {
  deal: DealWithVision;
  onActionClick: (action: NextAction) => void;
  disabled?: boolean;
}

export function ResumePanel({ deal, onActionClick, disabled }: ResumePanelProps) {
  // Compute suggested next steps
  const suggestions: NextAction[] = [];
  
  // Priority 1: Missing critical fields
  if (!deal.zip) {
    suggestions.push({
      id: 'resume-confirm-zip',
      label: 'Confirm ZIP code',
      intent: 'add_task',
      priority: 'HIGH',
      payload: { title: 'Confirm ZIP code', priority: 'HIGH' },
    });
  }
  
  if (!deal.beds) {
    suggestions.push({
      id: 'resume-confirm-beds',
      label: 'Confirm bedrooms',
      intent: 'add_task',
      priority: 'HIGH',
      payload: { title: 'Confirm number of bedrooms', priority: 'HIGH' },
    });
  }
  
  // Priority 2: High-priority open tasks (show top 2)
  const highPriorityTasks = deal.tasks
    .filter(t => t.status === 'OPEN' && t.priority === 'HIGH')
    .slice(0, 2);
  
  for (const task of highPriorityTasks) {
    suggestions.push({
      id: `resume-task-${task.id}`,
      label: task.title,
      intent: 'none',
      priority: 'HIGH',
      payload: {},
    });
  }
  
  // Priority 3: Stage-based suggestions
  if (deal.stage === 'SOURCING' || deal.stage === 'NUMBERS') {
    if (deal.zip && deal.beds) {
      suggestions.push({
        id: 'resume-section8-check',
        label: 'Run Section 8 rent check',
        intent: 'run_section8_rent_check',
        priority: 'MED',
        payload: { zip: deal.zip, beds: deal.beds },
      });
    }
  }
  
  // Priority 4: No artifact created yet and stage >= OFFER_DRAFT
  const stageOrder = ['SOURCING', 'NUMBERS', 'AGENT_CALL', 'OFFER_DRAFT', 'OFFER_SENT', 'UNDER_CONTRACT', 'SUBMIT', 'DISPO'];
  const currentStageIndex = stageOrder.indexOf(deal.stage);
  const offerDraftIndex = stageOrder.indexOf('OFFER_DRAFT');
  
  const hasOfferArtifact = deal.timeline?.some(e => 
    e.type === 'ARTIFACT_CREATED' && e.meta?.kind === 'offer_email'
  );
  
  if (currentStageIndex >= offerDraftIndex && !hasOfferArtifact) {
    suggestions.push({
      id: 'resume-draft-offer',
      label: 'Draft offer email',
      intent: 'draft_offer_email',
      priority: 'MED',
      payload: {},
    });
  }
  
  // Limit to 4 suggestions
  const topSuggestions = suggestions.slice(0, 4);
  
  // Get last activity
  const lastEvent = getLastEvent(deal);
  const lastActivity = lastEvent 
    ? `Last activity: ${formatRelativeTime(lastEvent.ts)}`
    : 'No recent activity';
  
  if (topSuggestions.length === 0) {
    return null;
  }
  
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h4 style={styles.title}>▶️ Resume</h4>
        <span style={styles.lastActivity}>{lastActivity}</span>
      </div>
      
      <div style={styles.suggestions}>
        {topSuggestions.map((action) => (
          <button
            key={action.id}
            onClick={() => onActionClick(action)}
            disabled={disabled}
            style={{
              ...styles.suggestionButton,
              ...(disabled ? styles.suggestionButtonDisabled : {}),
            }}
          >
            <span style={styles.suggestionLabel}>{action.label}</span>
            <span 
              style={{
                ...styles.priorityBadge,
                ...getPriorityStyle(action.priority),
              }}
            >
              {action.priority}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function getPriorityStyle(priority: 'HIGH' | 'MED' | 'LOW') {
  switch (priority) {
    case 'HIGH':
      return { backgroundColor: '#fecaca', color: '#991b1b' };
    case 'MED':
      return { backgroundColor: '#fed7aa', color: '#9a3412' };
    case 'LOW':
      return { backgroundColor: '#d1fae5', color: '#065f46' };
  }
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '16px',
    backgroundColor: '#eff6ff',
    borderRadius: '8px',
    border: '2px solid #3b82f6',
    marginBottom: '16px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  title: {
    margin: 0,
    fontSize: '16px',
    fontWeight: '600',
    color: '#1e40af',
  },
  lastActivity: {
    fontSize: '12px',
    color: '#6b7280',
  },
  suggestions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  suggestionButton: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    fontSize: '14px',
    fontWeight: '500',
    color: '#111827',
    backgroundColor: '#ffffff',
    border: '1px solid #3b82f6',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    textAlign: 'left',
  },
  suggestionButtonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  suggestionLabel: {
    flex: 1,
  },
  priorityBadge: {
    fontSize: '10px',
    fontWeight: '600',
    padding: '3px 8px',
    borderRadius: '10px',
    marginLeft: '8px',
  },
};
