import { useState, useEffect, useRef } from 'react';
import type { ChatRequest, Citation, TrainingResult } from '@hmhw/shared';
import type { DealWithVision } from '../types/deal';
import { sendChat, healthCheck, formatBackendError, type BackendError } from '../lib/backendClient';
import { getActiveTabUrl } from '../lib/tabContext';
import { isZillowListingUrl } from '../lib/tabContext';
import { captureFromActiveTab, getDealDisplayTitle } from '../lib/capturePipeline';
import { ConnectionStatus } from './components/ConnectionStatus';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ActiveUrlBar } from './components/ActiveUrlBar';
import { CaptureBanner } from './components/CaptureBanner';
import { DealList } from './components/DealList';
import { DealDetailsPanel } from './components/DealDetailsPanel';
import * as dealsDb from '../storage/dealsDb';
import * as appStateDb from '../storage/appStateDb';
import { cacheDealImages } from '../lib/imagePipeline';
import { analyzeDealPhotos } from '../lib/visionPipeline';
import { executeNextAction, mergeDealPatch, type NextAction, type ChatMessageWithKind } from '../lib/actionExecutor';
import { NextActionsBar } from './components/NextActionsBar';
import { ArtifactMessage } from './components/ArtifactMessage';
import { Citations } from './components/Citations';
import { TrainingScorecard } from './components/TrainingScorecard';
import { appendDealEvent } from '../lib/eventLogger';

interface ChatMessageWithId extends ChatMessageWithKind {
  nextActions?: NextAction[];
  citations?: Citation[];
  training?: TrainingResult;
}


function App() {
  // Connection state
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [lastCheckTime, setLastCheckTime] = useState<Date | undefined>();

  // UI state
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [activeUrl, setActiveUrl] = useState<string | undefined>();

  // Deal state (persisted in IndexedDB)
  const [deals, setDeals] = useState<DealWithVision[]>([]);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [isLoadingDeals, setIsLoadingDeals] = useState<boolean>(true);
  const [dbError, setDbError] = useState<string | null>(null);

  // Capture state
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [captureSuccess, setCaptureSuccess] = useState<boolean>(false);
  
  // Vision analysis state
  const [isAnalyzingPhotos, setIsAnalyzingPhotos] = useState<boolean>(false);

  // Chat state
  const [messages, setMessages] = useState<ChatMessageWithId[]>([]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  
  // Action execution state
  const [isExecutingAction, setIsExecutingAction] = useState<boolean>(false);
  
  // Training mode state
  const [isTrainingMode, setIsTrainingMode] = useState<boolean>(false);
  const [trainingScenario, setTrainingScenario] = useState<string>('call_agent');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load deals from IndexedDB on mount
  useEffect(() => {
    loadDealsFromDb();
  }, []);

  // Check backend connection on mount
  useEffect(() => {
    checkConnection();
  }, []);

  // Get active tab URL on mount
  useEffect(() => {
    loadActiveTabUrl();
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadDealsFromDb = async () => {
    try {
      console.log('[App] Loading deals from IndexedDB...');
      const loadedDeals = await dealsDb.listDeals();
      setDeals(loadedDeals);
      
      // Load selected deal ID from app state
      const savedSelectedDealId = await appStateDb.getState<string>(
        appStateDb.StateKeys.SELECTED_DEAL_ID
      );
      
      if (savedSelectedDealId && loadedDeals.some(d => d.dealId === savedSelectedDealId)) {
        // Saved selection is still valid
        setSelectedDealId(savedSelectedDealId);
      } else if (loadedDeals.length > 0) {
        // Auto-select most recent deal
        setSelectedDealId(loadedDeals[0].dealId);
      }
      
      console.log(`[App] Loaded ${loadedDeals.length} deals from IndexedDB`);
      setIsLoadingDeals(false);
    } catch (error) {
      console.error('[App] Failed to load deals from IndexedDB:', error);
      setDbError('Failed to load deals. Using in-memory storage.');
      setIsLoadingDeals(false);
    }
  };

  const checkConnection = async () => {
    try {
      const result = await healthCheck();
      setIsConnected(result.ok);
      setLastCheckTime(new Date());
    } catch (error) {
      console.error('Health check failed:', error);
      setIsConnected(false);
      setLastCheckTime(new Date());
    }
  };

  const loadActiveTabUrl = async () => {
    const url = await getActiveTabUrl();
    setActiveUrl(url);
  };

  const handleCapture = async () => {
    if (!activeUrl || isCapturing) return;

    setIsCapturing(true);
    setCaptureSuccess(false);

    try {
      // Capture from active tab
      const result = await captureFromActiveTab(activeUrl);

      // Persist deal to IndexedDB
      if (!dbError) {
        try {
          await dealsDb.upsertDeal(result.deal);
          console.log('[App] Deal persisted to IndexedDB');
        } catch (error) {
          console.error('[App] Failed to persist deal:', error);
          // Continue with in-memory fallback
        }
      }
      
      // Log timeline events
      try {
        // CAPTURED event
        await appendDealEvent(result.deal.dealId, {
          type: 'CAPTURED',
          summary: 'Captured from Zillow',
        });
        
        // EXTRACTED event
        const extractionMeta: any = {
          parserVersion: result.parserVersion,
        };
        if (result.warnings && result.warnings.length > 0) {
          extractionMeta.warnings = result.warnings;
        }
        
        await appendDealEvent(result.deal.dealId, {
          type: 'EXTRACTED',
          summary: `Extracted listing details${result.parserVersion ? ` (${result.parserVersion})` : ''}`,
          meta: extractionMeta,
        });
        
        console.log('[App] Timeline events logged');
      } catch (error) {
        console.error('[App] Failed to log timeline events:', error);
      }

      // Update in-memory state (add to front for newest-first order)
      setDeals((prev) => [result.deal, ...prev]);

      // Select the new deal and persist selection
      setSelectedDealId(result.deal.dealId);
      if (!dbError) {
        try {
          await appStateDb.setState(
            appStateDb.StateKeys.SELECTED_DEAL_ID,
            result.deal.dealId
          );
        } catch (error) {
          console.error('[App] Failed to persist selected deal ID:', error);
        }
      }

      // Show success message
      setCaptureSuccess(true);
      setTimeout(() => setCaptureSuccess(false), 3000);

      // Cache images in the background (non-blocking)
      // Keep UI responsive while images download
      if (result.deal.media && 
          (result.deal.media.thumbnailUrls.length > 0 || result.deal.media.heroImageUrl)) {
        console.log('[App] Starting background image caching...');
        cacheDealImages(result.deal)
          .then(async (cacheResult) => {
            console.log(
              `[App] Image caching complete: hero=${cacheResult.heroCached}, thumbs=${cacheResult.thumbsCached}`
            );
            
            // Log IMAGES_CACHED event
            try {
              await appendDealEvent(result.deal.dealId, {
                type: 'IMAGES_CACHED',
                summary: `Cached ${cacheResult.thumbsCached} thumbnail${cacheResult.thumbsCached !== 1 ? 's' : ''}`,
                meta: {
                  count: cacheResult.thumbsCached,
                  hero: cacheResult.heroCached,
                  warnings: cacheResult.warnings.length > 0 ? cacheResult.warnings : undefined,
                },
              });
            } catch (error) {
              console.error('[App] Failed to log IMAGES_CACHED event:', error);
            }
            
            if (cacheResult.warnings.length > 0) {
              console.warn('[App] Image caching warnings:', cacheResult.warnings);
            }
          })
          .catch((error) => {
            console.error('[App] Image caching failed:', error);
          });
      }
    } catch (error) {
      console.error('Capture failed:', error);
      // Could show error toast here
    } finally {
      setIsCapturing(false);
    }
  };

  const handleSelectDeal = async (dealId: string) => {
    setSelectedDealId(dealId);
    
    // Persist selection
    if (!dbError) {
      try {
        await appStateDb.setState(appStateDb.StateKeys.SELECTED_DEAL_ID, dealId);
      } catch (error) {
        console.error('[App] Failed to persist selected deal ID:', error);
      }
    }
  };

  const handleDeleteDeal = async (dealId: string) => {
    // Confirm deletion
    const deal = deals.find(d => d.dealId === dealId);
    const dealTitle = deal ? getDealDisplayTitle(deal) : dealId;
    
    if (!window.confirm(`Delete deal "${dealTitle}"?\n\nThis action cannot be undone.`)) {
      return;
    }

    try {
      // Delete from IndexedDB
      if (!dbError) {
        await dealsDb.deleteDeal(dealId);
        console.log('[App] Deal deleted from IndexedDB');
      }

      // Update in-memory state
      const updatedDeals = deals.filter(d => d.dealId !== dealId);
      setDeals(updatedDeals);

      // If deleted deal was selected, select next most recent or none
      if (selectedDealId === dealId) {
        const newSelectedId = updatedDeals.length > 0 ? updatedDeals[0].dealId : null;
        setSelectedDealId(newSelectedId);
        
        // Persist new selection
        if (!dbError && newSelectedId) {
          try {
            await appStateDb.setState(
              appStateDb.StateKeys.SELECTED_DEAL_ID,
              newSelectedId
            );
          } catch (error) {
            console.error('[App] Failed to persist selected deal ID:', error);
          }
        }
      }
    } catch (error) {
      console.error('[App] Failed to delete deal:', error);
      alert('Failed to delete deal. Please try again.');
    }
  };

  const handleRecacheImages = async (deal: DealWithVision) => {
    try {
      console.log(`[App] Re-caching images for deal ${deal.dealId}...`);
      const result = await cacheDealImages(deal);
      
      console.log(
        `[App] Re-cache complete: hero=${result.heroCached}, thumbs=${result.thumbsCached}`
      );
      
      if (result.warnings.length > 0) {
        alert(
          `Images cached with warnings:\n${result.warnings.join('\n')}\n\n` +
          `Hero: ${result.heroCached ? 'Cached' : 'Failed'}\n` +
          `Thumbnails: ${result.thumbsCached} cached`
        );
      } else {
        alert(
          `Images cached successfully!\n\n` +
          `Hero: ${result.heroCached ? 'Cached' : 'N/A'}\n` +
          `Thumbnails: ${result.thumbsCached} cached`
        );
      }
    } catch (error) {
      console.error('[App] Re-cache failed:', error);
      alert('Failed to cache images. Check console for details.');
    }
  };
  
  const handleAnalyzePhotos = async (deal: DealWithVision) => {
    setIsAnalyzingPhotos(true);
    
    try {
      console.log(`[App] Analyzing photos for deal ${deal.dealId}...`);
      
      // Run vision analysis
      const visionResult = await analyzeDealPhotos(deal);
      
      console.log(`[App] Vision analysis complete: ${visionResult.rehabBucket}, ${visionResult.flags.length} flags`);
      
      // Update deal with vision results
      const updatedDeal: DealWithVision = {
        ...deal,
        vision: visionResult,
      };
      
      // Persist to IndexedDB
      if (!dbError) {
        await dealsDb.updateDeal(updatedDeal.dealId, updatedDeal);
        console.log('[App] Vision results saved to IndexedDB');
      }
      
      // Update in-memory state
      setDeals((prev) =>
        prev.map((d) => (d.dealId === deal.dealId ? updatedDeal : d))
      );
      
      // Log VISION_ANALYZED event
      try {
        await appendDealEvent(deal.dealId, {
          type: 'VISION_ANALYZED',
          summary: `Vision: rehab bucket ${visionResult.rehabBucket}, ${visionResult.flags.length} flag${visionResult.flags.length !== 1 ? 's' : ''}`,
          meta: {
            rehabBucket: visionResult.rehabBucket,
            flagCount: visionResult.flags.length,
            warnings: visionResult.warnings,
          },
        });
      } catch (error) {
        console.error('[App] Failed to log VISION_ANALYZED event:', error);
      }
      
      // Show success message
      const flagsSummary = visionResult.flags
        .slice(0, 3)
        .map((f) => `• ${f.category} (${f.severity})`)
        .join('\n');
      
      alert(
        `Photo analysis complete!\n\n` +
        `Rehab Level: ${visionResult.rehabBucket}\n` +
        `Flags: ${visionResult.flags.length}\n\n` +
        `${flagsSummary}${visionResult.flags.length > 3 ? '\n• ...' : ''}`
      );
      
    } catch (error) {
      console.error('[App] Photo analysis failed:', error);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (errorMessage.includes('No cached thumbnails')) {
        alert(
          'No cached thumbnails found.\n\n' +
          'Please click the 🔄 button to cache images first, then try analyzing again.'
        );
      } else if (errorMessage.includes('Backend') || errorMessage.includes('Network')) {
        alert(
          'Failed to analyze photos - backend connection issue.\n\n' +
          'Make sure the backend is running and connected.'
        );
      } else {
        alert(`Failed to analyze photos:\n\n${errorMessage}`);
      }
    } finally {
      setIsAnalyzingPhotos(false);
    }
  };

  const getSelectedDeal = (): DealWithVision | undefined => {
    return deals.find((d) => d.dealId === selectedDealId);
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isSending) return;

    const userMessage: ChatMessageWithId = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputMessage.trim(),
      kind: 'text',
    };

    // Add user message immediately
    setMessages((prev) => [...prev, userMessage]);
    setInputMessage('');
    setIsSending(true);

    try {
      // Build chat request with history and context
      const chatRequest: ChatRequest = {
        message: userMessage.content,
        activeUrl: activeUrl,
        messages: messages.map(({ role, content }) => ({ role, content })),
        deal: getSelectedDeal(),
        trainingMode: isTrainingMode,
        trainingScenario: isTrainingMode ? (trainingScenario as any) : undefined,
      };

      // Send to backend
      const response = await sendChat(chatRequest);

      // Apply dealPatch if present
      if (response.dealPatch && selectedDealId) {
        const selectedDeal = getSelectedDeal();
        if (selectedDeal) {
          const mergedDeal = mergeDealPatch(selectedDeal, response.dealPatch);
          await dealsDb.updateDeal(selectedDealId, mergedDeal);
          setDeals((prev) => prev.map((d) => (d.dealId === selectedDealId ? mergedDeal : d)));
          console.log('[App] Applied dealPatch from backend', response.dealPatch);
        }
      }

      // Add assistant response with nextActions, citations, and training
      const assistantMessage: ChatMessageWithId = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.assistantMessage,
        kind: 'text',
        nextActions: response.nextActions,
        citations: response.citations,
        training: response.training,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Update connection status on successful request
      setIsConnected(true);
      setLastCheckTime(new Date());
    } catch (error) {
      console.error('Chat error:', error);

      // Add error message
      const backendError = error as BackendError;
      const errorMessage: ChatMessageWithId = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `❌ ${formatBackendError(backendError)}`,
        kind: 'text',
      };

      setMessages((prev) => [...prev, errorMessage]);

      // Update connection status
      setIsConnected(false);
      setLastCheckTime(new Date());
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  
  const handleExecuteAction = async (action: NextAction) => {
    const selectedDeal = getSelectedDeal();
    if (!selectedDeal) {
      console.error('[App] No selected deal for action execution');
      return;
    }
    
    setIsExecutingAction(true);
    
    try {
      console.log(`[App] Executing action: ${action.intent}`, action);
      
      // Build execution context
      const ctx = {
        selectedDeal,
        updateDeal: async (dealId: string, updates: Partial<DealWithVision>) => {
          await dealsDb.updateDeal(dealId, updates);
          setDeals((prev) => prev.map((d) => (d.dealId === dealId ? { ...d, ...updates } : d)));
        },
        appendChatMessage: (message: ChatMessageWithId) => {
          setMessages((prev) => [...prev, message]);
        },
        getBackendUrl: async () => {
          const { getBackendUrl } = await import('../lib/backendClient');
          return getBackendUrl();
        },
      };
      
      // Execute action
      const result = await executeNextAction(action, ctx);
      
      if (!result.ok) {
        console.error('[App] Action execution failed:', result.userVisibleMessage);
        // Error message already appended by executor if needed
      } else {
        console.log('[App] Action executed successfully:', result.userVisibleMessage);
      }
    } catch (error) {
      console.error('[App] Action execution error:', error);
      
      // Append error message
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: `❌ Failed to execute action: ${error instanceof Error ? error.message : 'Unknown error'}`,
          kind: 'text',
        },
      ]);
    } finally {
      setIsExecutingAction(false);
    }
  };

  const shouldShowCaptureBanner = activeUrl && isZillowListingUrl(activeUrl);
  const selectedDeal = getSelectedDeal();

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h1 style={styles.title}>HMHW Coach MVP</h1>
        <button
          onClick={() => setSettingsOpen(true)}
          style={styles.settingsButton}
          title="Settings"
        >
          ⚙️
        </button>
      </div>

      {/* DB Error Warning Banner */}
      {dbError && (
        <div style={styles.errorBanner}>
          ⚠️ {dbError}
        </div>
      )}

      {/* Connection Status */}
      <ConnectionStatus isConnected={isConnected} lastCheckTime={lastCheckTime} />
      
      {/* Training Mode Controls */}
      <div style={styles.trainingControls}>
        <label style={styles.trainingLabel}>
          <input
            type="checkbox"
            checked={isTrainingMode}
            onChange={(e) => setIsTrainingMode(e.target.checked)}
            style={styles.trainingCheckbox}
          />
          <span style={styles.trainingLabelText}>🎭 Training Mode</span>
        </label>
        {isTrainingMode && (
          <select
            value={trainingScenario}
            onChange={(e) => setTrainingScenario(e.target.value)}
            style={styles.trainingScenarioSelect}
          >
            <option value="call_agent">Agent Call</option>
            <option value="offer_email">Offer Email</option>
            <option value="seller_finance_pitch">Seller Finance Pitch</option>
            <option value="sub2_objections">Subject-To Objections</option>
            <option value="fixflip_lowball">Fix & Flip Lowball</option>
          </select>
        )}
      </div>

      {/* Active URL Bar */}
      <ActiveUrlBar activeUrl={activeUrl} />

      {/* Capture Banner (only on Zillow listing pages) */}
      {shouldShowCaptureBanner && (
        <CaptureBanner
          onCapture={handleCapture}
          isCapturing={isCapturing}
          captureSuccess={captureSuccess}
        />
      )}

      {/* Deal List (collapsible) */}
      {isLoadingDeals ? (
        <div style={styles.loadingBanner}>
          Loading deals...
        </div>
      ) : deals.length > 0 ? (
        <DealList
          deals={deals}
          selectedDealId={selectedDealId}
          onSelectDeal={handleSelectDeal}
          onDeleteDeal={handleDeleteDeal}
        />
      ) : null}

      {/* Scrollable Content Area */}
      <div style={styles.scrollableContent}>
        {/* Deal Details Panel - Shows ALL extracted data */}
        {selectedDeal ? (
          <DealDetailsPanel 
            deal={selectedDeal} 
            onRecache={() => handleRecacheImages(selectedDeal)}
            onAnalyzePhotos={() => handleAnalyzePhotos(selectedDeal)}
            analyzingPhotos={isAnalyzingPhotos}
            onActionClick={handleExecuteAction}
            executingAction={isExecutingAction}
          />
        ) : (
          <div style={styles.dealContextStub}>
            <span style={styles.dealContextLabel}>📋 No active deal</span>
            <span style={styles.dealContextHint}>
              {shouldShowCaptureBanner
                ? 'Click "Capture This Listing" above'
                : 'Navigate to a Zillow listing to capture'}
            </span>
          </div>
        )}
      </div>

      {/* Chat Area */}
      <div style={styles.chatArea}>
        {messages.length === 0 ? (
          <div style={styles.emptyState}>
            <p style={styles.emptyText}>👋 Welcome to HMHW Coach</p>
            <p style={styles.emptySubtext}>
              {isConnected
                ? selectedDeal
                  ? `Ask me about ${getDealDisplayTitle(selectedDeal)}`
                  : 'Capture a Zillow listing or ask me anything'
                : '⚠️ Backend disconnected. Check settings.'}
            </p>
          </div>
        ) : (
          <div style={styles.messageList}>
            {messages.map((msg) => (
              <div key={msg.id}>
                <div
                  style={msg.role === 'user' ? styles.userMessage : styles.assistantMessage}
                >
                  <div style={styles.messageLabel}>
                    {msg.role === 'user' 
                      ? (isTrainingMode ? '🎭 You' : '👤 You')
                      : (isTrainingMode ? '🎭 Agent/Coach' : '🤖 Assistant')}
                  </div>
                  <div style={styles.messageText}>
                    {msg.content}
                  </div>
                  
                  {/* Render artifact if present */}
                  {msg.kind === 'artifact' && msg.artifactTitle && msg.artifactBody && (
                    <ArtifactMessage
                      title={msg.artifactTitle}
                      body={msg.artifactBody}
                      kind={msg.artifactKind}
                    />
                  )}
                  
                  {/* Render next actions if present */}
                  {msg.role === 'assistant' && msg.nextActions && msg.nextActions.length > 0 && (
                    <NextActionsBar
                      actions={msg.nextActions}
                      onActionClick={handleExecuteAction}
                      disabled={isExecutingAction}
                    />
                  )}
                  
                  {/* Render citations if present */}
                  {msg.role === 'assistant' && msg.citations && msg.citations.length > 0 && (
                    <Citations citations={msg.citations} />
                  )}
                  
                  {/* Render training scorecard if present */}
                  {msg.role === 'assistant' && msg.training && (
                    <TrainingScorecard
                      training={msg.training}
                      onStartNextDrill={() => {
                        // TODO: Start next drill based on training.next_drill
                        setInputMessage('Start next drill');
                      }}
                    />
                  )}
                </div>
              </div>
            ))}
            {isSending && (
              <div style={styles.assistantMessage}>
                <div style={styles.messageLabel}>🤖 Assistant</div>
                <div style={styles.messageText}>Thinking...</div>
              </div>
            )}
            {isExecutingAction && (
              <div style={styles.assistantMessage}>
                <div style={styles.messageLabel}>🤖 Assistant</div>
                <div style={styles.messageText}>Executing action...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div style={styles.inputArea}>
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={isConnected ? 'Type your message...' : 'Backend disconnected'}
          style={styles.input}
          disabled={isSending}
        />
        <button
          onClick={handleSendMessage}
          style={styles.sendButton}
          disabled={isSending || !inputMessage.trim()}
        >
          {isSending ? '...' : 'Send'}
        </button>
      </div>

      {/* Settings Drawer */}
      <SettingsDrawer isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    backgroundColor: '#f9fafb',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    backgroundColor: '#ffffff',
    borderBottom: '1px solid #e5e7eb',
  },
  title: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#111827',
    margin: 0,
  },
  settingsButton: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    padding: '8px',
    borderRadius: '6px',
    transition: 'background-color 0.2s',
  },
  errorBanner: {
    padding: '12px 16px',
    backgroundColor: '#fef2f2',
    color: '#991b1b',
    fontSize: '13px',
    borderBottom: '1px solid #fecaca',
    textAlign: 'center',
  },
  loadingBanner: {
    padding: '12px 16px',
    backgroundColor: '#eff6ff',
    color: '#1e40af',
    fontSize: '13px',
    borderBottom: '1px solid #bfdbfe',
    textAlign: 'center',
  },
  dealContext: {
    padding: '10px 16px',
    backgroundColor: '#eff6ff',
    borderBottom: '1px solid #bfdbfe',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
  },
  dealContextInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flex: 1,
  },
  recacheButton: {
    background: 'none',
    border: '1px solid #bfdbfe',
    fontSize: '16px',
    cursor: 'pointer',
    padding: '4px 8px',
    borderRadius: '4px',
    transition: 'all 0.2s',
    backgroundColor: '#ffffff',
  },
  dealContextStub: {
    padding: '12px 16px',
    backgroundColor: '#f3f4f6',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    margin: '12px',
    borderRadius: '8px',
  },
  scrollableContent: {
    flex: 1,
    overflowY: 'auto',
    overflowX: 'hidden',
    minHeight: 0, // Important for proper flex shrinking
  },
  dealContextLabel: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#1e40af',
  },
  dealContextStage: {
    fontSize: '12px',
    color: '#3b82f6',
    padding: '2px 8px',
    backgroundColor: '#dbeafe',
    borderRadius: '4px',
  },
  dealContextHint: {
    fontSize: '11px',
    color: '#9ca3af',
  },
  chatArea: {
    flexShrink: 0, // Don't shrink chat area
    height: '250px', // Fixed height for chat
    overflowY: 'auto',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    borderTop: '2px solid #e5e7eb',
  },
  emptyState: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
  },
  emptyText: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#374151',
    margin: 0,
  },
  emptySubtext: {
    fontSize: '14px',
    color: '#9ca3af',
    margin: 0,
    textAlign: 'center',
  },
  messageList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  userMessage: {
    alignSelf: 'flex-end',
    maxWidth: '80%',
    backgroundColor: '#3b82f6',
    color: '#ffffff',
    padding: '12px 16px',
    borderRadius: '12px',
    borderBottomRightRadius: '4px',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    maxWidth: '80%',
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    padding: '12px 16px',
    borderRadius: '12px',
    borderBottomLeftRadius: '4px',
  },
  messageLabel: {
    fontSize: '11px',
    fontWeight: '600',
    marginBottom: '6px',
    opacity: 0.8,
  },
  messageText: {
    fontSize: '14px',
    lineHeight: '1.5',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
  },
  errorText: {
    color: '#dc2626',
  },
  inputArea: {
    flexShrink: 0, // Never shrink input area
    padding: '16px 20px',
    backgroundColor: '#ffffff',
    borderTop: '1px solid #e5e7eb',
    display: 'flex',
    gap: '12px',
  },
  input: {
    flex: 1,
    padding: '10px 14px',
    fontSize: '14px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  sendButton: {
    padding: '10px 24px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#ffffff',
    backgroundColor: '#3b82f6',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    minWidth: '70px',
  },
  trainingControls: {
    padding: '8px 20px',
    backgroundColor: '#f0f4f8',
    borderBottom: '1px solid #d0d7de',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
  },
  trainingLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
    fontSize: '13px',
  },
  trainingCheckbox: {
    cursor: 'pointer',
  },
  trainingLabelText: {
    fontWeight: '500',
    color: '#24292f',
  },
  trainingScenarioSelect: {
    padding: '4px 8px',
    fontSize: '13px',
    border: '1px solid #d0d7de',
    borderRadius: '6px',
    backgroundColor: 'white',
    cursor: 'pointer',
  },
};

export default App;
