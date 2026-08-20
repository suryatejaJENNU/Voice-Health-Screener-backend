import { useCallback, useRef, useState } from 'react';

/**
 * Push-to-talk recorder: startRecording() begins capturing mic audio,
 * stopRecording() stops it and hands the *complete utterance* back as a
 * single Blob via onUtterance. This is the "record a turn, send it, wait
 * for the AI's turn" flow the assignment calls out as an acceptable and
 * expected pattern for a take-home window.
 */
export function useAudioRecorder(onUtterance) {
  const [isRecording, setIsRecording] = useState(false);
  const [micError, setMicError] = useState(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);

  const startRecording = useCallback(async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        onUtterance?.(blob);
      };

      recorder.start(250); // gather in small slices; combined into one blob on stop
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (err) {
      console.error('Microphone access denied or unsupported:', err);
      setMicError(
        'Microphone access was denied or is unavailable. Please allow mic access and try again.'
      );
    }
  }, [onUtterance]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    setIsRecording(false);
  }, []);

  return { isRecording, micError, startRecording, stopRecording };
}
