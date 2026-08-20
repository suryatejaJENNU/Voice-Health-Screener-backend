export default function CallControls({
  callState, // 'idle' | 'connecting' | 'active' | 'ended'
  isRecording,
  isSpeaking,
  onStartCall,
  onEndCall,
  onHoldStart,
  onHoldEnd,
  lang,
  onLangChange,
}) {
  const inCall = callState === 'active';

  return (
    <div className="call-controls">
      {!inCall && (
        <div className="lang-select">
          <label>
            <input
              type="radio"
              name="lang"
              value="en"
              checked={lang === 'en'}
              onChange={() => onLangChange('en')}
            />
            English
          </label>
          <label>
            <input
              type="radio"
              name="lang"
              value="hi"
              checked={lang === 'hi'}
              onChange={() => onLangChange('hi')}
            />
            हिन्दी (Hindi)
          </label>
        </div>
      )}

      {!inCall ? (
        <button
          className="btn btn-start"
          onClick={onStartCall}
          disabled={callState === 'connecting'}
        >
          {callState === 'connecting' ? 'Connecting…' : '🎙️ Start Call'}
        </button>
      ) : (
        <>
          <button
            className={`btn btn-hold ${isRecording ? 'recording' : ''}`}
            onMouseDown={onHoldStart}
            onMouseUp={onHoldEnd}
            onMouseLeave={() => isRecording && onHoldEnd()}
            onTouchStart={(e) => {
              e.preventDefault();
              onHoldStart();
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              onHoldEnd();
            }}
          >
            {isRecording ? '🔴 Release to send' : isSpeaking ? '🤖 Agent speaking…' : '🎤 Hold to talk'}
          </button>
          <button className="btn btn-end" onClick={onEndCall}>
            ⏹ End Call
          </button>
        </>
      )}
    </div>
  );
}
