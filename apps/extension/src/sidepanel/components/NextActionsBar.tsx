/**
 * NextActionsBar - displays clickable action buttons below assistant messages
 */

import React from 'react';
import type { NextAction } from '../../lib/actionExecutor';

interface NextActionsBarProps {
  actions: NextAction[];
  onActionClick: (action: NextAction) => void;
  disabled?: boolean;
}

export function NextActionsBar({ actions, onActionClick, disabled }: NextActionsBarProps) {
  if (actions.length === 0) {
    return null;
  }
  
  const getPriorityColor = (priority: 'HIGH' | 'MED' | 'LOW') => {
    switch (priority) {
      case 'HIGH': return '#ef4444';
      case 'MED': return '#f59e0b';
      case 'LOW': return '#10b981';
    }
  };
  
  return (
    <div style={styles.container}>
      <div style={styles.label}>Suggested actions:</div>
      <div style={styles.actions}>
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={() => onActionClick(action)}
            disabled={disabled}
            style={{
              ...styles.actionButton,
              ...(disabled ? styles.actionButtonDisabled : {}),
            }}
            title={action.intent}
          >
            <span style={styles.actionLabel}>{action.label}</span>
            <span 
              style={{
                ...styles.priorityBadge,
                backgroundColor: getPriorityColor(action.priority) + '20',
                color: getPriorityColor(action.priority),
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

const styles: Record<string, React.CSSProperties> = {
  container: {
    marginTop: '12px',
    padding: '12px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  },
  label: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: '8px',
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  actionButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 12px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#374151',
    backgroundColor: '#ffffff',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  actionButtonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  actionLabel: {
    color: '#111827',
  },
  priorityBadge: {
    fontSize: '10px',
    fontWeight: '600',
    padding: '2px 6px',
    borderRadius: '10px',
  },
};
