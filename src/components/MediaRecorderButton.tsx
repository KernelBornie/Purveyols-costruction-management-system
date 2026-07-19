// components/MediaRecorderButton.tsx
import React, { useState, useRef } from 'react';
import { Mic, Video, Square, Loader2 } from 'lucide-react';

type MediaType = 'audio' | 'video';

interface MediaRecorderButtonProps {
  type: MediaType;
  onRecordingComplete: (data: string, duration: number, mimeType: string) => void;
  className?: string;
}

export default function MediaRecorderButton({ type, onRecordingComplete, className }: MediaRecorderButtonProps) {
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startTimeRef = useRef<number>(0);

  const startRecording = async () => {
    try {
      const constraints = type === 'audio' ? { audio: true } : { audio: true, video: true };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      const mimeType = type === 'audio' ? 'audio/webm' : 'video/webm';
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      startTimeRef.current = Date.now();

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = (reader.result as string).split(',')[1];
          const duration = (Date.now() - startTimeRef.current) / 1000;
          onRecordingComplete(base64, duration, mimeType);
          setRecording(false);
          setLoading(false);
          // Release all tracks
          stream.getTracks().forEach(track => track.stop());
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorder.start();
      setRecording(true);
    } catch (err) {
      alert(`Could not access ${type} device: ${err}`);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      setLoading(true);
    }
  };

  return (
    <button
      type="button"
      onClick={recording ? stopRecording : startRecording}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
        recording
          ? 'bg-rose-500 text-white animate-pulse'
          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
      } ${className}`}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : recording ? (
        <Square className="h-3.5 w-3.5" />
      ) : type === 'audio' ? (
        <Mic className="h-3.5 w-3.5" />
      ) : (
        <Video className="h-3.5 w-3.5" />
      )}
      {recording ? 'Stop' : type === 'audio' ? 'Voice' : 'Video'}
    </button>
  );
}