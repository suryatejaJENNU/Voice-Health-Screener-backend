import { useCallback, useEffect, useRef, useState } from 'react';
import CallControls from './components/CallControls.jsx';
import StatusBadge from './components/StatusBadge.jsx';
import Transcript from './components/Transcript.jsx';
import HealthReport from './components/HealthReport.jsx';
import { useWebSocket } from './hooks/useWebSocket.js';
import { useAudioRecorder } from './hooks/useAudioRecorder.js';
import { useAudioPlayer } from './hooks/useAudioPlayer.js';

export default function App() {
  const [callState, setCallState] = useState('idle'); // idle | connecting | active | ended
  const [status, setStatus] = useState('idle'); // idle | listening | thinking | speaking
  const [turns, setTurns] = useState([]);
  const [report, setReport] = useState(null);
  const [lang, setLang] = useState('en');
  const [errorMsg, setErrorMsg] = useState(null);

  const player = useAudioPlayer();
  const errorTimeoutRef = useRef(null);
  const thinkingWatchdogRef = useRef(null);

  const flashError = useCallback((msg) => {
    setErrorMsg(msg);
    clearTimeout(errorTimeoutRef.current);
    errorTimeoutRef.current = setTimeout(() => setErrorMsg(null), 5000);
  }, []);

  // Safety net: if we ever sit on "thinking" for too long (e.g. the server
  // hung talking to the AI provider), stop waiting and let the user try again instead
  // of being stuck forever with no feedback.
  const armThinkingWatchdog = useCallback(() => {
    clearTimeout(thinkingWatchdogRef.current);
    thinkingWatchdogRef.current = setTimeout(() => {
      setStatus('listening');
      flashError("That's taking too long — the AI didn't respond in time. Check the server terminal and try again.");
    }, 25000);
  }, [flashError]);

  const clearThinkingWatchdog = useCallback(() => {
    clearTimeout(thinkingWatchdogRef.current);
  }, []);

  const handleServerEvent = useCallback(
    (payload) => {
      switch (payload.event) {
        case 'STATUS': {
          if (payload.status === 'THINKING') {
            setStatus('thinking');
            armThinkingWatchdog();
          }
          if (payload.status === 'LISTENING') {
            setStatus('listening');
            clearThinkingWatchdog();
          }
          if (payload.status === 'CONNECTED') setStatus('listening');
          if (payload.status === 'GENERATING_REPORT') {
            setStatus('thinking');
            armThinkingWatchdog();
          }
          break;
        }
        case 'TRANSCRIPT_UPDATE': {
          setTurns((prev) => [...prev, { role: payload.role, text: payload.text }]);
          break;
        }
        case 'AGENT_TEXT': {
          setStatus('speaking');
          clearThinkingWatchdog();
          break;
        }
        case 'AGENT_AUDIO': {
          if (payload.audio) {
            player.enqueue(payload.audio, payload.mime);
          } else {
            setStatus('listening');
          }
          break;
        }
        case 'FINAL_REPORT': {
          clearThinkingWatchdog();
          setReport(payload.report);
          setCallState('ended');
          setStatus('idle');
          break;
        }
        case 'ERROR': {
          clearThinkingWatchdog();
          setStatus('listening');
          flashError(payload.message || 'Something went wrong.');
          break;
        }
        default:
          break;
      }
    },
    [player, flashError, armThinkingWatchdog, clearThinkingWatchdog]
  );

  const ws = useWebSocket(handleServerEvent);

  const onUtterance = useCallback(
    (blob) => {
      if (blob.size < 500) return; // essentially empty recording, don't bother sending
      ws.sendBinary(blob);
      setStatus('thinking');
    },
    [ws]
  );

  const recorder = useAudioRecorder(onUtterance);

  const handleStartCall = useCallback(async () => {
    setCallState('connecting');
    setErrorMsg(null);
    try {
      await ws.connect();
      setCallState('active');
      setTurns([]);
      setReport(null);
      ws.sendJson({ event: 'START_CALL', lang });
    } catch (err) {
      setCallState('idle');
      flashError('Could not connect to the server. Is the backend running?');
    }
  }, [ws, lang, flashError]);

  const handleEndCall = useCallback(() => {
    recorder.stopRecording();
    player.stop();
    ws.sendJson({ event: 'END_CALL' });
    setStatus('thinking');
  }, [recorder, player, ws]);

  const handleHoldStart = useCallback(() => {
    // Barge-in: cut the agent off the instant the user wants to talk again.
    if (player.isSpeaking) player.stop();
    recorder.startRecording();
  }, [player, recorder]);

  const handleHoldEnd = useCallback(() => {
    recorder.stopRecording();
  }, [recorder]);

  const handleRestart = useCallback(() => {
    ws.disconnect();
    setCallState('idle');
    setStatus('idle');
    setTurns([]);
    setReport(null);
  }, [ws]);

  useEffect(() => {
    if (callState === 'ended') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [callState]);

  return (
    <div className="app-shell">
      <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-icon">🩺</div>
            <div>
              <h1>Voice Health Screener</h1>
              <p className="subtitle">Spoken health intake with an AI assistant</p>
            </div>
          </div>
          <div className="header-chip"><span className="dot" /> English + Hindi</div>
        </div>
      </header>

      {errorMsg && <div className="error-banner">{errorMsg}</div>}
      {recorder.micError && <div className="error-banner">{recorder.micError}</div>}

      <main className="main-content">
      {callState !== 'ended' ? (
        <>
          <div className="status-row">
            <StatusBadge status={callState === 'idle' ? 'idle' : status} />
          </div>

          <CallControls
            callState={callState}
            isRecording={recorder.isRecording}
            isSpeaking={player.isSpeaking}
            onStartCall={handleStartCall}
            onEndCall={handleEndCall}
            onHoldStart={handleHoldStart}
            onHoldEnd={handleHoldEnd}
            lang={lang}
            onLangChange={setLang}
          />

          <div className="conversation-layout">
            <div className="panel transcript-panel">
              <div className="panel-title"><h2>Conversation</h2><span>{turns.length} turns</span></div>
              <Transcript turns={turns} />
            </div>
            <aside className="panel side-panel">
              <h3>How it works</h3>
              <p>Hold the microphone, speak naturally, then release. Aya processes each turn and keeps the conversation context.</p>
              <ul className="side-list">
                <li>Speech-to-text</li><li>Context-aware AI response</li><li>Voice response in your language</li><li>Structured health report</li>
              </ul>
            </aside>
          </div>
        </>
      ) : (
        <HealthReport report={report} onRestart={handleRestart} />
      )}
      </main>

      <footer className="app-footer">
        <p>Hold the mic button to speak, release to send. STT / LLM / TTS via Sarvam AI.</p>
      </footer>
      <button className="back-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top" title="Back to top">↑</button>
      </div>
    </div>
  );
}
