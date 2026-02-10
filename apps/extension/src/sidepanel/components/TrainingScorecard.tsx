import React from 'react';
import type { TrainingResult } from '@hmhw/shared';

interface TrainingScorecardProps {
  training: TrainingResult;
  onStartNextDrill?: () => void;
}

export function TrainingScorecard({ training, onStartNextDrill }: TrainingScorecardProps) {
  const getScoreColor = (score: number): string => {
    if (score >= 85) return '#0969da'; // Blue - excellent
    if (score >= 70) return '#1a7f37'; // Green - good
    if (score >= 50) return '#bf8700'; // Yellow - okay
    return '#cf222e'; // Red - needs work
  };

  const getScoreLabel = (score: number): string => {
    if (score >= 85) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Fair';
    return 'Needs Practice';
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.headerIcon}>🎯</span>
        <span style={styles.headerText}>Training Scorecard</span>
      </div>

      {/* Score */}
      <div style={styles.scoreSection}>
        <div style={{ ...styles.scoreCircle, borderColor: getScoreColor(training.score) }}>
          <div style={{ ...styles.scoreNumber, color: getScoreColor(training.score) }}>
            {training.score}
          </div>
          <div style={styles.scoreLabel}>{getScoreLabel(training.score)}</div>
        </div>
      </div>

      {/* Strengths */}
      {training.strengths && training.strengths.length > 0 && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>✅ Strengths</div>
          <ul style={styles.list}>
            {training.strengths.map((strength, i) => (
              <li key={i} style={styles.listItem}>{strength}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Misses */}
      {training.misses && training.misses.length > 0 && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>⚠️ Misses</div>
          <ul style={styles.list}>
            {training.misses.map((miss, i) => (
              <li key={i} style={styles.listItem}>{miss}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Better Lines */}
      {training.better_lines && training.better_lines.length > 0 && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>💡 Better Lines</div>
          <ul style={styles.list}>
            {training.better_lines.map((line, i) => (
              <li key={i} style={styles.betterLine}>"{line}"</li>
            ))}
          </ul>
        </div>
      )}

      {/* Next Drill */}
      {training.next_drill && (
        <div style={styles.nextDrill}>
          <div style={styles.nextDrillLabel}>Next Drill:</div>
          <div style={styles.nextDrillText}>{training.next_drill}</div>
          {onStartNextDrill && (
            <button onClick={onStartNextDrill} style={styles.nextDrillButton}>
              Start Next Drill →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    marginTop: '12px',
    padding: '14px',
    background: '#f6f8fa',
    border: '2px solid #0969da',
    borderRadius: '8px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '12px',
    paddingBottom: '10px',
    borderBottom: '2px solid #d0d7de',
  },
  headerIcon: {
    fontSize: '18px',
  },
  headerText: {
    fontSize: '15px',
    fontWeight: '600',
    color: '#24292f',
  },
  scoreSection: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: '16px',
  },
  scoreCircle: {
    width: '100px',
    height: '100px',
    borderRadius: '50%',
    border: '4px solid',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'white',
  },
  scoreNumber: {
    fontSize: '32px',
    fontWeight: '700',
  },
  scoreLabel: {
    fontSize: '11px',
    color: '#57606a',
    marginTop: '2px',
  },
  section: {
    marginBottom: '12px',
  },
  sectionTitle: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#24292f',
    marginBottom: '6px',
  },
  list: {
    margin: '0',
    paddingLeft: '20px',
  },
  listItem: {
    fontSize: '13px',
    color: '#24292f',
    marginBottom: '4px',
    lineHeight: '1.4',
  },
  betterLine: {
    fontSize: '13px',
    color: '#0969da',
    marginBottom: '6px',
    lineHeight: '1.4',
    fontStyle: 'italic',
  },
  nextDrill: {
    marginTop: '14px',
    padding: '10px',
    background: '#ddf4ff',
    border: '1px solid #54aeff',
    borderRadius: '6px',
  },
  nextDrillLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#0969da',
    marginBottom: '4px',
  },
  nextDrillText: {
    fontSize: '13px',
    color: '#24292f',
    marginBottom: '8px',
  },
  nextDrillButton: {
    background: '#0969da',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    padding: '8px 14px',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    width: '100%',
  },
};
