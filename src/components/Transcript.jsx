import { useEffect, useRef } from 'react';

export default function Transcript({ turns }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns]);

  if (turns.length === 0) {
    return <div className="transcript-empty">The conversation will appear here once the call starts.</div>;
  }

  return (
    <div className="transcript">
      {turns.map((t, i) => (
        <div key={i} className={`turn turn-${t.role}`}>
          <span className="turn-speaker">{t.role === 'assistant' ? 'Aya' : 'You'}</span>
          <p className="turn-text">{t.text}</p>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
