import type { DealWithVision } from '../../types/deal';
import { ConditionPanel } from './ConditionPanel';
import { Timeline } from './Timeline';
import { ResumePanel } from './ResumePanel';
import type { NextAction } from '../../lib/actionExecutor';

interface DealDetailsPanelProps {
  deal: DealWithVision;
  onRecache: () => void;
  onAnalyzePhotos: () => void;
  analyzingPhotos?: boolean;
  onActionClick: (action: NextAction) => void;
  executingAction?: boolean;
}

/**
 * Comprehensive display of all extracted deal data
 * Shows everything the LLM will have access to
 */
export function DealDetailsPanel({ deal, onRecache, onAnalyzePhotos, analyzingPhotos, onActionClick, executingAction }: DealDetailsPanelProps) {
  const hasThumbnails = (deal.media?.thumbnailUrls?.length || 0) > 0;
  
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>📊 Complete Listing Data</h3>
        <div style={styles.headerButtons}>
          <button 
            onClick={onAnalyzePhotos} 
            style={{
              ...styles.analyzeBtn,
              ...(analyzingPhotos ? styles.analyzeBtnDisabled : {}),
              ...((!hasThumbnails) ? styles.analyzeBtnDisabled : {})
            }}
            disabled={analyzingPhotos || !hasThumbnails}
            title={!hasThumbnails ? "No cached thumbnails - re-cache images first" : "Analyze property photos with AI"}
          >
            {analyzingPhotos ? '⏳ Analyzing...' : '🔍 Analyze Photos'}
          </button>
          <button onClick={onRecache} style={styles.recacheBtn} title="Re-cache images">
            🔄
          </button>
        </div>
      </div>
      
      {/* Resume Panel - suggested next steps */}
      <ResumePanel 
        deal={deal} 
        onActionClick={onActionClick}
        disabled={executingAction}
      />
      
      {/* Show Condition Panel if vision analysis exists */}
      {deal.vision && (
        <ConditionPanel vision={deal.vision} />
      )}
      
      {/* Timeline */}
      {deal.timeline && deal.timeline.length > 0 && (
        <Timeline events={deal.timeline} />
      )}

      {/* Core Property Info */}
      <section style={styles.section}>
        <h4 style={styles.sectionTitle}>🏠 Property Information</h4>
        <DataRow label="Address" value={deal.addressFull} />
        <DataRow label="City" value={deal.city} />
        <DataRow label="State" value={deal.state} />
        <DataRow label="ZIP" value={deal.zip} />
        <DataRow label="Price" value={deal.price ? `$${deal.price.toLocaleString()}` : undefined} />
        <DataRow label="Beds" value={deal.beds} />
        <DataRow label="Baths" value={deal.baths} />
        <DataRow label="Sq Ft" value={deal.sqft ? deal.sqft.toLocaleString() : undefined} />
        <DataRow label="Property Type" value={deal.propertyType} />
        <DataRow label="Year Built" value={deal.yearBuilt} />
        <DataRow label="Days on Zillow" value={deal.daysOnZillow} />
      </section>

      {/* Description */}
      {deal.descriptionText && (
        <section style={styles.section}>
          <h4 style={styles.sectionTitle}>📝 Description</h4>
          <div style={styles.textBlock}>{deal.descriptionText}</div>
        </section>
      )}

      {/* Facts & Features */}
      {deal.factsFeaturesText && (
        <section style={styles.section}>
          <h4 style={styles.sectionTitle}>✨ Facts & Features</h4>
          <div style={styles.textBlock}>{deal.factsFeaturesText}</div>
        </section>
      )}

      {/* Media Info */}
      <section style={styles.section}>
        <h4 style={styles.sectionTitle}>🖼️ Media</h4>
        <DataRow label="Hero Image" value={deal.media?.heroImageUrl ? '✓ Available' : '✗ Missing'} />
        <DataRow label="Thumbnails" value={`${deal.media?.thumbnailUrls?.length || 0} images`} />
      </section>

      {/* Metadata */}
      <section style={styles.section}>
        <h4 style={styles.sectionTitle}>📋 Metadata</h4>
        <DataRow label="Source" value={deal.source} />
        <DataRow label="Stage" value={deal.stage} />
        <DataRow label="Deal ID" value={deal.dealId} small />
        <DataRow label="Captured At" value={new Date(deal.capturedAt).toLocaleString()} small />
        <DataRow label="Source URL" value={deal.sourceUrl} small link />
      </section>

      {/* Tasks */}
      {deal.tasks && deal.tasks.length > 0 && (
        <section style={styles.section}>
          <h4 style={styles.sectionTitle}>✅ Tasks ({deal.tasks.length})</h4>
          {deal.tasks.map((task, idx) => (
            <div key={idx} style={styles.taskItem}>
              <span style={styles.taskStatus}>{task.status === 'OPEN' ? '⭕' : '✓'}</span>
              <span style={styles.taskTitle}>{task.title}</span>
              <span style={styles.taskPriority}>
                {task.priority === 'HIGH' ? '🔴' : task.priority === 'MED' ? '🟡' : '🟢'}
              </span>
            </div>
          ))}
        </section>
      )}

      {/* Stop Signs */}
      {deal.stopSigns && deal.stopSigns.length > 0 && (
        <section style={styles.section}>
          <h4 style={styles.sectionTitle}>🛑 Stop Signs ({deal.stopSigns.length})</h4>
          {deal.stopSigns.map((sign, idx) => (
            <div key={idx} style={styles.stopSignItem}>
              <span style={styles.stopSignIcon}>⚠️</span>
              <div>
                <div style={styles.stopSignReason}>{sign.message}</div>
                <div style={styles.stopSignDetails}>
                  Code: {sign.code} | Severity: {sign.severity}
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Raw Data Preview (for debugging) */}
      <details style={styles.details}>
        <summary style={styles.summary}>🔍 Raw JSON (for debugging)</summary>
        <pre style={styles.pre}>{JSON.stringify(deal, null, 2)}</pre>
      </details>
    </div>
  );
}

interface DataRowProps {
  label: string;
  value: string | number | undefined;
  small?: boolean;
  link?: boolean;
}

function DataRow({ label, value, small, link }: DataRowProps) {
  if (value === undefined || value === null) {
    return (
      <div style={styles.dataRow}>
        <span style={styles.dataLabel}>{label}:</span>
        <span style={styles.dataMissing}>—</span>
      </div>
    );
  }

  return (
    <div style={styles.dataRow}>
      <span style={styles.dataLabel}>{label}:</span>
      {link ? (
        <a
          href={String(value)}
          target="_blank"
          rel="noopener noreferrer"
          style={{ ...styles.dataValue, ...(small ? styles.dataValueSmall : {}), color: '#3b82f6' }}
        >
          {String(value)}
        </a>
      ) : (
        <span style={{ ...styles.dataValue, ...(small ? styles.dataValueSmall : {}) }}>
          {String(value)}
        </span>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '16px',
    backgroundColor: '#ffffff',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '12px',
    borderBottom: '2px solid #e5e7eb',
  },
  title: {
    margin: 0,
    fontSize: '16px',
    fontWeight: '600',
    color: '#111827',
  },
  headerButtons: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  analyzeBtn: {
    padding: '6px 12px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#ffffff',
    backgroundColor: '#3b82f6',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  analyzeBtnDisabled: {
    backgroundColor: '#9ca3af',
    cursor: 'not-allowed',
  },
  recacheBtn: {
    background: 'none',
    border: 'none',
    fontSize: '18px',
    cursor: 'pointer',
    padding: '4px 8px',
    borderRadius: '4px',
    transition: 'background-color 0.2s',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  sectionTitle: {
    margin: 0,
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
    marginBottom: '4px',
  },
  dataRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: '6px 0',
    borderBottom: '1px solid #f3f4f6',
  },
  dataLabel: {
    fontSize: '13px',
    color: '#6b7280',
    fontWeight: '500',
    minWidth: '120px',
  },
  dataValue: {
    fontSize: '13px',
    color: '#111827',
    fontWeight: '400',
    textAlign: 'right',
    wordBreak: 'break-word',
    maxWidth: '60%',
  },
  dataValueSmall: {
    fontSize: '11px',
    color: '#6b7280',
  },
  dataMissing: {
    fontSize: '13px',
    color: '#d1d5db',
    fontStyle: 'italic',
  },
  textBlock: {
    fontSize: '12px',
    color: '#374151',
    lineHeight: '1.6',
    padding: '12px',
    backgroundColor: '#f9fafb',
    borderRadius: '6px',
    border: '1px solid #e5e7eb',
    maxHeight: '200px',
    overflowY: 'auto',
  },
  taskItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    backgroundColor: '#f9fafb',
    borderRadius: '6px',
    fontSize: '13px',
  },
  taskStatus: {
    fontSize: '14px',
  },
  taskTitle: {
    flex: 1,
    color: '#374151',
  },
  taskPriority: {
    fontSize: '12px',
  },
  stopSignItem: {
    display: 'flex',
    gap: '8px',
    padding: '8px 12px',
    backgroundColor: '#fef2f2',
    borderRadius: '6px',
    border: '1px solid #fecaca',
  },
  stopSignIcon: {
    fontSize: '16px',
  },
  stopSignReason: {
    fontSize: '13px',
    color: '#991b1b',
    fontWeight: '600',
  },
  stopSignDetails: {
    fontSize: '12px',
    color: '#7f1d1d',
    marginTop: '4px',
  },
  details: {
    fontSize: '12px',
    color: '#6b7280',
    marginTop: '8px',
  },
  summary: {
    cursor: 'pointer',
    fontWeight: '500',
    padding: '8px',
    backgroundColor: '#f9fafb',
    borderRadius: '6px',
    userSelect: 'none',
  },
  pre: {
    fontSize: '11px',
    lineHeight: '1.4',
    padding: '12px',
    backgroundColor: '#1f2937',
    color: '#d1d5db',
    borderRadius: '6px',
    overflowX: 'auto',
    maxHeight: '400px',
    overflowY: 'auto',
    margin: '8px 0 0 0',
  },
};
