/**
 * ConditionPanel - displays vision analysis results (rehab bucket + flags)
 */

import React from 'react';
import type { DealVision } from '../../types/deal';
import { getImageBlobByUrl } from '../../storage/imagesDb';

interface ConditionPanelProps {
  vision: DealVision;
}

export function ConditionPanel({ vision }: ConditionPanelProps) {
  const [flagImageUrls, setFlagImageUrls] = React.useState<Map<string, string>>(new Map());
  
  // Load blob URLs for flag images
  React.useEffect(() => {
    const loadFlagImages = async () => {
      const urlMap = new Map<string, string>();
      
      for (const flag of vision.flags) {
        if (flag.imageUrl) {
          try {
            const blob = await getImageBlobByUrl(flag.imageUrl);
            if (blob) {
              const objectUrl = URL.createObjectURL(blob);
              urlMap.set(flag.imageUrl, objectUrl);
            }
          } catch (error) {
            console.error('[ConditionPanel] Failed to load flag image:', error);
          }
        }
      }
      
      setFlagImageUrls(urlMap);
    };
    
    loadFlagImages();
    
    // Cleanup object URLs on unmount
    return () => {
      flagImageUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [vision]);
  
  // Get bucket color and icon
  const getBucketStyle = (bucket: DealVision['rehabBucket']) => {
    switch (bucket) {
      case 'COSMETIC':
        return { color: '#10b981', icon: '🎨', label: 'Cosmetic' };
      case 'LIGHT':
        return { color: '#3b82f6', icon: '🔧', label: 'Light Rehab' };
      case 'MODERATE':
        return { color: '#f59e0b', icon: '🛠️', label: 'Moderate Rehab' };
      case 'HEAVY':
        return { color: '#ef4444', icon: '⚠️', label: 'Heavy Rehab' };
      default:
        return { color: '#6b7280', icon: '❓', label: 'Unknown' };
    }
  };
  
  const bucketStyle = getBucketStyle(vision.rehabBucket);
  
  // Get severity color
  const getSeverityColor = (severity: 'LOW' | 'MED' | 'HIGH') => {
    switch (severity) {
      case 'LOW': return '#10b981';
      case 'MED': return '#f59e0b';
      case 'HIGH': return '#ef4444';
    }
  };
  
  return (
    <div style={styles.container}>
      <h4 style={styles.title}>🏗️ Property Condition</h4>
      
      {/* Rehab Bucket */}
      <div style={{ ...styles.bucketBadge, backgroundColor: bucketStyle.color + '20', borderColor: bucketStyle.color }}>
        <span style={{ fontSize: '24px' }}>{bucketStyle.icon}</span>
        <div style={styles.bucketInfo}>
          <div style={{ ...styles.bucketLabel, color: bucketStyle.color }}>{bucketStyle.label}</div>
          <div style={styles.bucketSubtext}>Estimated repair level</div>
        </div>
      </div>
      
      {/* Warnings */}
      {vision.warnings && vision.warnings.length > 0 && (
        <div style={styles.warningsBox}>
          {vision.warnings.map((warning: string, idx: number) => (
            <div key={idx} style={styles.warningItem}>⚠️ {warning}</div>
          ))}
        </div>
      )}
      
      {/* Flags */}
      {vision.flags.length > 0 && (
        <div style={styles.flagsSection}>
          <div style={styles.flagsHeader}>Observations ({vision.flags.length})</div>
          
          {vision.flags.map((flag: DealVision['flags'][0], idx: number) => (
            <div key={idx} style={styles.flagCard}>
              {/* Flag image thumbnail if available */}
              {flag.imageUrl && flagImageUrls.has(flag.imageUrl) && (
                <img 
                  src={flagImageUrls.get(flag.imageUrl)} 
                  alt={flag.category}
                  style={styles.flagImage}
                />
              )}
              
              <div style={styles.flagContent}>
                <div style={styles.flagHeader}>
                  <span style={styles.flagCategory}>{flag.category}</span>
                  <div style={styles.flagBadges}>
                    <span style={{ ...styles.badge, backgroundColor: getSeverityColor(flag.severity) + '20', color: getSeverityColor(flag.severity) }}>
                      {flag.severity}
                    </span>
                    <span style={{ ...styles.badge, backgroundColor: '#6b7280' + '20', color: '#6b7280' }}>
                      {flag.confidence} confidence
                    </span>
                  </div>
                </div>
                <div style={styles.flagEvidence}>{flag.evidence}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* Analyzed timestamp */}
      <div style={styles.timestamp}>
        Analyzed {new Date(vision.analyzedAt).toLocaleString()}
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
    margin: '0 0 16px 0',
    fontSize: '16px',
    fontWeight: '600',
    color: '#111827',
  },
  bucketBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
    borderRadius: '8px',
    border: '2px solid',
    marginBottom: '16px',
  },
  bucketInfo: {
    flex: 1,
  },
  bucketLabel: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '2px',
  },
  bucketSubtext: {
    fontSize: '12px',
    color: '#6b7280',
  },
  warningsBox: {
    padding: '12px',
    backgroundColor: '#fef3c7',
    borderRadius: '6px',
    marginBottom: '16px',
    border: '1px solid #f59e0b',
  },
  warningItem: {
    fontSize: '13px',
    color: '#92400e',
    marginBottom: '4px',
  },
  flagsSection: {
    marginTop: '16px',
  },
  flagsHeader: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
    marginBottom: '12px',
  },
  flagCard: {
    display: 'flex',
    gap: '12px',
    padding: '12px',
    backgroundColor: '#f9fafb',
    borderRadius: '6px',
    border: '1px solid #e5e7eb',
    marginBottom: '8px',
  },
  flagImage: {
    width: '60px',
    height: '60px',
    objectFit: 'cover',
    borderRadius: '4px',
    flexShrink: 0,
  },
  flagContent: {
    flex: 1,
    minWidth: 0,
  },
  flagHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '6px',
    gap: '8px',
  },
  flagCategory: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#111827',
  },
  flagBadges: {
    display: 'flex',
    gap: '4px',
    flexWrap: 'wrap',
  },
  badge: {
    fontSize: '11px',
    fontWeight: '500',
    padding: '2px 8px',
    borderRadius: '12px',
    whiteSpace: 'nowrap',
  },
  flagEvidence: {
    fontSize: '13px',
    color: '#4b5563',
    lineHeight: '1.4',
  },
  timestamp: {
    marginTop: '16px',
    fontSize: '12px',
    color: '#9ca3af',
    textAlign: 'right',
  },
};
