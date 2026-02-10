/**
 * Timeline - displays chronological audit log for a deal
 */

import React, { useState } from 'react';
import type { DealEvent } from '../../types/deal';
import { formatRelativeTime, EVENT_TYPE_LABELS } from '../../lib/eventLogger';

interface TimelineProps {
  events: DealEvent[];
}

export function Timeline({ events }: TimelineProps) {
  const [showDetails, setShowDetails] = useState<string | null>(null);
  
  if (!events || events.length === 0) {
    return (
      <div style={styles.container}>
        <h4 style={styles.title}>📅 Timeline</h4>
        <div style={styles.empty}>No timeline events yet</div>
      </div>
    );
  }
  
  // Show newest first
  const sortedEvents = [...events].reverse();
  
  return (
    <div style={styles.container}>
      <h4 style={styles.title}>📅 Timeline ({events.length})</h4>
      
      <div style={styles.eventList}>
        {sortedEvents.map((event) => (
          <div key={event.id} style={styles.eventRow}>
            <div style={styles.eventHeader}>
              <span style={styles.eventType}>
                {EVENT_TYPE_LABELS[event.type] || event.type}
              </span>
              <span style={styles.eventTime}>
                {formatRelativeTime(event.ts)}
              </span>
            </div>
            <div style={styles.eventSummary}>{event.summary}</div>
            
            {/* Show meta details (DEV toggle) */}
            {event.meta && (
              <div style={styles.metaToggle}>
                <button
                  onClick={() => setShowDetails(showDetails === event.id ? null : event.id)}
                  style={styles.metaButton}
                >
                  {showDetails === event.id ? '▼ Hide details' : '▶ Show details'}
                </button>
                {showDetails === event.id && (
                  <pre style={styles.metaContent}>
                    {JSON.stringify(event.meta, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '16px',
    backgroundColor: '#ffffff',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    marginBottom: '16px',
  },
  title: {
    margin: '0 0 12px 0',
    fontSize: '16px',
    fontWeight: '600',
    color: '#111827',
  },
  empty: {
    fontSize: '13px',
    color: '#9ca3af',
    fontStyle: 'italic',
    padding: '8px 0',
  },
  eventList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  eventRow: {
    padding: '12px',
    backgroundColor: '#f9fafb',
    borderRadius: '6px',
    border: '1px solid #e5e7eb',
  },
  eventHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px',
  },
  eventType: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#374151',
  },
  eventTime: {
    fontSize: '11px',
    color: '#9ca3af',
  },
  eventSummary: {
    fontSize: '13px',
    color: '#111827',
    lineHeight: '1.4',
  },
  metaToggle: {
    marginTop: '8px',
  },
  metaButton: {
    fontSize: '11px',
    color: '#6b7280',
    backgroundColor: 'transparent',
    border: 'none',
    padding: '4px 0',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
  metaContent: {
    marginTop: '8px',
    fontSize: '11px',
    backgroundColor: '#1f2937',
    color: '#d1d5db',
    padding: '8px',
    borderRadius: '4px',
    overflowX: 'auto',
    maxHeight: '200px',
    overflowY: 'auto',
  },
};
