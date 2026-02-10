interface ConnectionStatusProps {
  isConnected: boolean;
  lastCheckTime?: Date;
}

export function ConnectionStatus({ isConnected, lastCheckTime }: ConnectionStatusProps) {
  const formatTime = (date: Date | undefined) => {
    if (!date) return '';
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div style={styles.container}>
      <div style={styles.status}>
        <span style={styles.label}>Backend:</span>
        <span style={isConnected ? styles.connected : styles.disconnected}>
          {isConnected ? '● Connected' : '● Disconnected'}
        </span>
      </div>
      {lastCheckTime && (
        <span style={styles.time}>
          Last checked: {formatTime(lastCheckTime)}
        </span>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    backgroundColor: '#f9fafb',
    borderBottom: '1px solid #e5e7eb',
    fontSize: '12px',
  },
  status: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  label: {
    color: '#6b7280',
    fontWeight: '500',
  },
  connected: {
    color: '#10b981',
    fontWeight: '600',
  },
  disconnected: {
    color: '#ef4444',
    fontWeight: '600',
  },
  time: {
    color: '#9ca3af',
    fontSize: '11px',
  },
};

