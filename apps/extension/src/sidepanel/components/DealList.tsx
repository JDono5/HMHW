import { useState } from 'react';
import type { Deal } from '@hmhw/shared';
import { DealListItem } from './DealListItem';

interface DealListProps {
  deals: Deal[];
  selectedDealId: string | null;
  onSelectDeal: (dealId: string) => void;
  onDeleteDeal: (dealId: string) => void;
}

export function DealList({ deals, selectedDealId, onSelectDeal, onDeleteDeal }: DealListProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  if (deals.length === 0) {
    return null;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header} onClick={() => setIsExpanded(!isExpanded)}>
        <div style={styles.headerContent}>
          <span style={styles.headerIcon}>📋</span>
          <span style={styles.headerTitle}>Deals</span>
          <span style={styles.headerCount}>({deals.length})</span>
        </div>
        <span style={styles.expandIcon}>
          {isExpanded ? '▼' : '▶'}
        </span>
      </div>

      {isExpanded && (
        <div style={styles.list}>
          {deals.map((deal) => (
            <DealListItem
              key={deal.dealId}
              deal={deal}
              isSelected={deal.dealId === selectedDealId}
              onClick={() => onSelectDeal(deal.dealId)}
              onDelete={() => onDeleteDeal(deal.dealId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    backgroundColor: '#ffffff',
    borderBottom: '1px solid #e5e7eb',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    cursor: 'pointer',
    backgroundColor: '#f9fafb',
    borderBottom: '1px solid #e5e7eb',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  headerIcon: {
    fontSize: '16px',
  },
  headerTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#111827',
  },
  headerCount: {
    fontSize: '13px',
    color: '#6b7280',
  },
  expandIcon: {
    fontSize: '12px',
    color: '#6b7280',
  },
  list: {
    maxHeight: '300px',
    overflowY: 'auto',
  },
};

