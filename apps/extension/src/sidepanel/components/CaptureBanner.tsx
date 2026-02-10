interface CaptureBannerProps {
  onCapture: () => void;
  isCapturing: boolean;
  captureSuccess: boolean;
}

export function CaptureBanner({ onCapture, isCapturing, captureSuccess }: CaptureBannerProps) {
  return (
    <div style={styles.container}>
      <div style={styles.content}>
        <div style={styles.textContainer}>
          <div style={styles.title}>
            📌 Zillow Listing Detected
          </div>
          <div style={styles.subtitle}>
            Creates a Deal Card from this Zillow page
          </div>
        </div>
        <button
          onClick={onCapture}
          disabled={isCapturing}
          style={{
            ...styles.button,
            ...(isCapturing ? styles.buttonDisabled : {}),
          }}
        >
          {isCapturing ? 'Capturing...' : 'Capture This Listing'}
        </button>
      </div>
      
      {captureSuccess && (
        <div style={styles.successMessage}>
          ✓ Listing captured successfully!
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    backgroundColor: '#eff6ff',
    border: '1px solid #3b82f6',
    borderRadius: '8px',
    margin: '12px 16px',
    overflow: 'hidden',
  },
  content: {
    padding: '12px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
  },
  textContainer: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  title: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#1e40af',
  },
  subtitle: {
    fontSize: '12px',
    color: '#60a5fa',
  },
  button: {
    padding: '8px 16px',
    fontSize: '13px',
    fontWeight: '600',
    color: '#ffffff',
    backgroundColor: '#3b82f6',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background-color 0.2s',
  },
  buttonDisabled: {
    backgroundColor: '#93c5fd',
    cursor: 'not-allowed',
  },
  successMessage: {
    padding: '8px 16px',
    backgroundColor: '#d1fae5',
    borderTop: '1px solid #10b981',
    fontSize: '13px',
    color: '#065f46',
    fontWeight: '500',
  },
};

