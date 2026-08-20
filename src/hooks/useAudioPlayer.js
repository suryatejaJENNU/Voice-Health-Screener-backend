import { useCallback, useRef, useState } from 'react';

function base64ToBlobUrl(base64, mime) {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mime || 'audio/mp3' });
  return URL.createObjectURL(blob);
}

/**
 * Plays queued base64-audio clips from the agent one after another
 * (never overlapping), and exposes stop() so the UI can implement
 * barge-in: cut the agent off the moment the user starts talking again.
 */
export function useAudioPlayer() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioElRef = useRef(null);
  const queueRef = useRef([]);
  const playingRef = useRef(false);

  const playNext = useCallback(() => {
    if (queueRef.current.length === 0) {
      playingRef.current = false;
      setIsSpeaking(false);
      return;
    }
    playingRef.current = true;
    setIsSpeaking(true);
    const { base64, mime } = queueRef.current.shift();
    const url = base64ToBlobUrl(base64, mime);
    const audio = new Audio(url);
    audioElRef.current = audio;
    audio.onended = () => {
      URL.revokeObjectURL(url);
      playNext();
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      playNext();
    };
    audio.play().catch(() => playNext());
  }, []);

  const enqueue = useCallback(
    (base64, mime = 'audio/mp3') => {
      if (!base64) return;
      queueRef.current.push({ base64, mime });
      if (!playingRef.current) playNext();
    },
    [playNext]
  );

  /** Barge-in: immediately stop whatever the agent is saying and clear the queue. */
  const stop = useCallback(() => {
    queueRef.current = [];
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    playingRef.current = false;
    setIsSpeaking(false);
  }, []);

  return { enqueue, stop, isSpeaking };
}
