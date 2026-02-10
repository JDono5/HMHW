import { useState, useEffect } from 'react';
import type { Deal } from '@hmhw/shared';
import { getCachedImageUrl } from '../../lib/imagePipeline';

interface DealListItemProps {
  deal: Deal;
  isSelected: boolean;
  onClick: () => void;
  onDelete: () => void;
}

export function DealListItem({ deal, isSelected, onClick, onDelete }: DealListItemProps) {
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  
  // Load cached thumbnail on mount and when deal changes
  useEffect(() => {
    let objectUrl: string | null = null;
    
    const loadThumbnail = async () => {
      // Check if deal has media
      if (!deal.media) {
        setThumbnailUrl(null);
        return;
      }
      
      // Try hero image first, then first thumbnail
      const imageUrl = deal.media.heroImageUrl || deal.media.thumbnailUrls[0];
      
      if (!imageUrl) {
        setThumbnailUrl(null);
        return;
      }
      
      try {
        objectUrl = await getCachedImageUrl(imageUrl);
        setThumbnailUrl(objectUrl);
      } catch (error) {
        console.warn('[DealListItem] Failed to load thumbnail:', error);
        setThumbnailUrl(null);
      }
    };
    
    loadThumbnail();
    
    // Cleanup: revoke object URL when component unmounts or deal changes
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [deal.dealId, deal.media?.heroImageUrl, deal.media?.thumbnailUrls]);
  
  const getDisplayTitle = () => {
    if (deal.addressFull) return deal.addressFull;
    
    // Try to extract readable part from URL
    try {
      const url = new URL(deal.sourceUrl);
      const pathParts = url.pathname.split('/').filter(Boolean);
      for (const part of pathParts) {
        if (part.length > 5 && !/^\d+$/.test(part)) {
          return part.replace(/-/g, ' ').replace(/_/g, ' ');
        }
      }
    } catch {}
    
    return 'Zillow Listing';
  };

  const getStageColor = (stage: string) => {
    const colors: Record<string, string> = {
      SOURCING: '#3b82f6',
      NUMBERS: '#8b5cf6',
      AGENT_CALL: '#ec4899',
      OFFER_DRAFT: '#f59e0b',
      OFFER_SENT: '#10b981',
      UNDER_CONTRACT: '#06b6d4',
      SUBMIT: '#14b8a6',
      DISPO: '#6366f1',
    };
    return colors[stage] || '#6b7280';
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent selecting the deal when clicking delete
    onDelete();
  };

  return (
    <div
      onClick={onClick}
      style={{
        ...styles.container,
        ...(isSelected ? styles.containerSelected : {}),
      }}
    >
      {/* Thumbnail or placeholder */}
      <div style={styles.thumbnailContainer}>
        {thumbnailUrl ? (
          <img 
            src={thumbnailUrl} 
            alt="Property" 
            style={styles.thumbnail}
          />
        ) : (
          <div style={styles.thumbnailPlaceholder}>
            🏠
          </div>
        )}
      </div>
      
      <div style={styles.content}>
        <div style={styles.title}>{getDisplayTitle()}</div>
        <div style={styles.subtitle}>
          <span 
            style={{
              ...styles.stageBadge,
              backgroundColor: getStageColor(deal.stage) + '20',
              color: getStageColor(deal.stage),
            }}
          >
            {deal.stage}
          </span>
          {deal.price && (
            <span style={styles.price}>
              ${deal.price.toLocaleString()}
            </span>
          )}
        </div>
      </div>
      <button
        onClick={handleDeleteClick}
        style={styles.deleteButton}
        title="Delete deal"
      >
        🗑️
      </button>
      {isSelected && (
        <div style={styles.selectedIndicator}>✓</div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px',
    cursor: 'pointer',
    borderBottom: '1px solid #e5e7eb',
    transition: 'background-color 0.2s',
    backgroundColor: '#ffffff',
  },
  containerSelected: {
    backgroundColor: '#eff6ff',
    borderLeft: '3px solid #3b82f6',
  },
  thumbnailContainer: {
    width: '48px',
    height: '48px',
    flexShrink: 0,
    borderRadius: '6px',
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  thumbnailPlaceholder: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
    fontSize: '20px',
  },
  icon: {
    fontSize: '20px',
  },
  content: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    minWidth: 0,
  },
  title: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#111827',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  subtitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '12px',
  },
  stageBadge: {
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '600',
  },
  price: {
    color: '#6b7280',
  },
  deleteButton: {
    background: 'none',
    border: 'none',
    fontSize: '16px',
    cursor: 'pointer',
    padding: '4px 8px',
    opacity: 0.5,
    transition: 'opacity 0.2s',
    borderRadius: '4px',
  },
  selectedIndicator: {
    fontSize: '16px',
    color: '#3b82f6',
    fontWeight: '700',
  },
};

