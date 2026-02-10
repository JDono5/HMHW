import { formatUrlForDisplay, isZillowListingUrl } from '../../lib/tabContext';

interface ActiveUrlBarProps {
  activeUrl: string | undefined;
}

export function ActiveUrlBar({ activeUrl }: ActiveUrlBarProps) {
  const isZillowListing = isZillowListingUrl(activeUrl);
  
  return (
    <div style={styles.container}>
      <span style={styles.label}>Active Tab:</span>
      <span style={styles.url} title={activeUrl}>
        {formatUrlForDisplay(activeUrl)}
      </span>
      {isZillowListing && (
        <span style={styles.badge}>Zillow Listing</span>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 12px',
    backgroundColor: '#f9fafb',
    borderBottom: '1px solid #e5e7eb',
    fontSize: '11px',
  },
  label: {
    color: '#6b7280',
    fontWeight: '500',
  },
  url: {
    color: '#374151',
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  badge: {
    padding: '2px 6px',
    backgroundColor: '#dbeafe',
    color: '#1e40af',
    borderRadius: '4px',
    fontSize: '10px',
    fontWeight: '600',
  },
};

