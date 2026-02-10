import React, { useState } from 'react';
import type { Citation } from '@hmhw/shared';

interface CitationsProps {
  citations: Citation[];
}

export function Citations({ citations }: CitationsProps) {
  const [expanded, setExpanded] = useState(false);

  if (!citations || citations.length === 0) {
    return null;
  }

  const handleCopyChunkId = (chunkId: string) => {
    navigator.clipboard.writeText(chunkId);
    console.log('[Citations] Copied chunk ID:', chunkId);
  };

  return (
    <div style={styles.container}>
      <button
        onClick={() => setExpanded(!expanded)}
        style={styles.toggleButton}
        title="Show/hide sources from HMHW Method Bible"
      >
        📚 {citations.length} Source{citations.length !== 1 ? 's' : ''} {expanded ? '▼' : '▶'}
      </button>

      {expanded && (
        <div style={styles.citationsList}>
          <div style={styles.header}>HMHW Method Bible Sources:</div>
          {citations.map((citation, index) => (
            <div key={citation.chunk_id} style={styles.citation}>
              <div style={styles.citationNumber}>{index + 1}.</div>
              <div style={styles.citationContent}>
                <div style={styles.sectionPath}>
                  {citation.section_path || 'Unknown Section'}
                </div>
                {citation.score !== undefined && (
                  <div style={styles.score}>
                    Relevance: {(citation.score * 100).toFixed(0)}%
                  </div>
                )}
                <button
                  onClick={() => handleCopyChunkId(citation.chunk_id)}
                  style={styles.chunkIdButton}
                  title="Copy chunk ID"
                >
                  {citation.chunk_id}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    marginTop: '8px',
    fontSize: '13px',
  },
  toggleButton: {
    background: '#f0f4f8',
    border: '1px solid #d0d7de',
    borderRadius: '4px',
    padding: '6px 10px',
    cursor: 'pointer',
    fontSize: '13px',
    color: '#0969da',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    width: '100%',
    justifyContent: 'flex-start',
    transition: 'background-color 0.2s',
  },
  citationsList: {
    marginTop: '8px',
    padding: '10px',
    background: '#f6f8fa',
    border: '1px solid #d0d7de',
    borderRadius: '4px',
  },
  header: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#57606a',
    marginBottom: '8px',
  },
  citation: {
    display: 'flex',
    gap: '8px',
    padding: '6px 0',
    borderBottom: '1px solid #d8dee4',
  },
  citationNumber: {
    color: '#57606a',
    fontWeight: '600',
    flexShrink: 0,
  },
  citationContent: {
    flex: 1,
  },
  sectionPath: {
    color: '#24292f',
    fontWeight: '500',
    marginBottom: '4px',
  },
  score: {
    fontSize: '11px',
    color: '#57606a',
    marginBottom: '4px',
  },
  chunkIdButton: {
    background: 'transparent',
    border: 'none',
    color: '#0969da',
    fontSize: '11px',
    fontFamily: 'monospace',
    cursor: 'pointer',
    padding: '2px 4px',
    borderRadius: '3px',
    textDecoration: 'underline',
  },
};
