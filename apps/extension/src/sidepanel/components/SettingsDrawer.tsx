import { useState } from 'react';
import { getBackendUrl, setBackendUrl, healthCheck, formatBackendError, type BackendError } from '../../lib/backendClient';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsDrawer({ isOpen, onClose }: SettingsDrawerProps) {
  const [backendUrl, setBackendUrlLocal] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Load current backend URL when drawer opens
  useState(() => {
    if (isOpen && !backendUrl) {
      getBackendUrl().then(setBackendUrlLocal);
    }
  });

  const handleSave = async () => {
    setIsSaving(true);
    setTestResult(null);
    try {
      await setBackendUrl(backendUrl);
      setTestResult({ success: true, message: 'Backend URL saved successfully!' });
      setTimeout(() => setTestResult(null), 3000);
    } catch (error) {
      setTestResult({ 
        success: false, 
        message: error instanceof Error ? error.message : 'Failed to save URL' 
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setIsLoading(true);
    setTestResult(null);
    try {
      const result = await healthCheck();
      if (result.ok) {
        setTestResult({ success: true, message: '✓ Connection successful! Backend is responding.' });
      } else {
        setTestResult({ success: false, message: 'Backend responded but health check failed.' });
      }
    } catch (error) {
      const backendError = error as BackendError;
      setTestResult({ 
        success: false, 
        message: formatBackendError(backendError)
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.drawer} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h2 style={styles.title}>Settings</h2>
          <button onClick={onClose} style={styles.closeButton}>✕</button>
        </div>

        <div style={styles.content}>
          <div style={styles.section}>
            <label style={styles.label}>Backend URL</label>
            <input
              type="text"
              value={backendUrl}
              onChange={(e) => setBackendUrlLocal(e.target.value)}
              placeholder="http://127.0.0.1:8000"
              style={styles.input}
            />
            <p style={styles.helpText}>
              The URL where your FastAPI backend is running
            </p>
          </div>

          <div style={styles.buttonGroup}>
            <button
              onClick={handleSave}
              disabled={isSaving || !backendUrl.trim()}
              style={styles.saveButton}
            >
              {isSaving ? 'Saving...' : 'Save URL'}
            </button>
            <button
              onClick={handleTestConnection}
              disabled={isLoading}
              style={styles.testButton}
            >
              {isLoading ? 'Testing...' : 'Test Connection'}
            </button>
          </div>

          {testResult && (
            <div style={testResult.success ? styles.successMessage : styles.errorMessage}>
              {testResult.message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    justifyContent: 'flex-end',
    zIndex: 1000,
  },
  drawer: {
    width: '100%',
    maxWidth: '400px',
    backgroundColor: '#ffffff',
    boxShadow: '-2px 0 8px rgba(0, 0, 0, 0.1)',
    display: 'flex',
    flexDirection: 'column',
    animation: 'slideIn 0.3s ease-out',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    borderBottom: '1px solid #e5e7eb',
  },
  title: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#111827',
    margin: 0,
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    color: '#6b7280',
    cursor: 'pointer',
    padding: '4px 8px',
    lineHeight: 1,
  },
  content: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
  },
  input: {
    padding: '10px 12px',
    fontSize: '14px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    outline: 'none',
  },
  helpText: {
    fontSize: '12px',
    color: '#6b7280',
    margin: 0,
  },
  buttonGroup: {
    display: 'flex',
    gap: '12px',
  },
  saveButton: {
    flex: 1,
    padding: '10px 16px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#ffffff',
    backgroundColor: '#3b82f6',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  testButton: {
    flex: 1,
    padding: '10px 16px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
    backgroundColor: '#f3f4f6',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  successMessage: {
    padding: '12px',
    backgroundColor: '#d1fae5',
    border: '1px solid #10b981',
    borderRadius: '6px',
    fontSize: '13px',
    color: '#065f46',
  },
  errorMessage: {
    padding: '12px',
    backgroundColor: '#fee2e2',
    border: '1px solid #ef4444',
    borderRadius: '6px',
    fontSize: '13px',
    color: '#991b1b',
  },
};

