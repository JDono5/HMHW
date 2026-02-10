/**
 * ArtifactMessage - displays special artifact messages with copy button
 */

import React, { useState } from 'react';
import { copyText } from '../../lib/clipboard';

interface ArtifactMessageProps {
  title: string;
  body: string;
  kind?: 'offer_email' | 'call_script' | 'explanation';
}

export function ArtifactMessage({ title, body, kind }: ArtifactMessageProps) {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = async () => {
    try {
      await copyText(body);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('[ArtifactMessage] Failed to copy:', error);
      alert('Failed to copy to clipboard');
    }
  };
  
  const getIcon = () => {
    switch (kind) {
      case 'offer_email': return '📧';
      case 'call_script': return '📞';
      case 'explanation': return '💡';
      default: return '📄';
    }
  };
  
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.titleRow}>
          <span style={styles.icon}>{getIcon()}</span>
          <span style={styles.title}>{title}</span>
        </div>
        <button
          onClick={handleCopy}
          style={{
            ...styles.copyButton,
            ...(copied ? styles.copyButtonCopied : {}),
          }}
        >
          {copied ? '✓ Copied' : '📋 Copy'}
        </button>
      </div>
      <pre style={styles.body}>{body}</pre>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    marginTop: '8px',
    border: '2px solid #3b82f6',
    borderRadius: '8px',
    backgroundColor: '#eff6ff',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    backgroundColor: '#dbeafe',
    borderBottom: '1px solid #3b82f6',
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  icon: {
    fontSize: '18px',
  },
  title: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#1e40af',
  },
  copyButton: {
    padding: '6px 12px',
    fontSize: '12px',
    fontWeight: '500',
    color: '#1e40af',
    backgroundColor: '#ffffff',
    border: '1px solid #3b82f6',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  copyButtonCopied: {
    backgroundColor: '#10b981',
    color: '#ffffff',
    borderColor: '#10b981',
  },
  body: {
    margin: 0,
    padding: '16px',
    fontSize: '13px',
    lineHeight: '1.6',
    color: '#1e293b',
    backgroundColor: '#ffffff',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
};
