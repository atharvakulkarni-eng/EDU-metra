import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { api } from '../api';
import {
  COLLEGE_SUBJECTS,
  getLanguageName,
  SUPPORTED_LANGUAGES,
  VOICE_SPEAKERS,
} from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';

interface VoiceLearningProps {
  defaultLanguage: string;
  onRecordSaved: () => void;
}

interface VoiceTurnResult {
  id: string;
  transcript: string;
  detectedLanguage: string;
  answer: string;
  audioUrl: string;
  speaker: string;
  models: { stt: string; llm: string; tts: string };
}

export const VoiceLearning: React.FC<VoiceLearningProps> = ({
  defaultLanguage,
  onRecordSaved,
}) => {
  const [language, setLanguage] = useState(
    ['mr-IN', 'hi-IN', 'en-IN', 'ta-IN', 'te-IN', 'bn-IN', 'gu-IN', 'kn-IN'].includes(defaultLanguage)
      ? defaultLanguage
      : 'mr-IN',
  );
  const [subject, setSubject] = useState(COLLEGE_SUBJECTS[0]);
  const [speaker, setSpeaker] = useState(VOICE_SPEAKERS[0].id);
  const [sttMode, setSttMode] = useState<'transcribe' | 'codemix'>('codemix');

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<VoiceTurnResult[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const submitAudioBlob = async (blob: Blob, filename: string) => {
    setError(null);
    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('audio', blob, filename);
      formData.append('language', language);
      formData.append('subject', subject);
      formData.append('speaker', speaker);
      formData.append('mode', sttMode);

      const res = await api.voiceAsk(formData);
      const audioUrl = `data:${res.mimeType};base64,${res.audioBase64}`;

      const item: VoiceTurnResult = {
        id: res.session.id,
        transcript: res.transcript,
        detectedLanguage: res.detectedLanguage,
        answer: res.answer,
        audioUrl,
        speaker: res.speaker,
        models: res.models,
      };
      setResults((prev) => [item, ...prev]);
      onRecordSaved();

      // Automatically play the spoken tutor answer
      const audio = new Audio(audioUrl);
      audio.play().catch(() => {
        // Browser autoplay policy fallback: user can press play on the rendered audio player
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone capture is not supported in this browser. You can upload an audio clip below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 500) {
          setError('Recording was too short. Please speak for at least 1–2 seconds.');
          return;
        }
        await submitAudioBlob(blob, 'student-question.webm');
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          if (prev >= 28) {
            // Saaras REST limit is 30 seconds
            recorder.stop();
            setIsRecording(false);
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setError('Microphone permission denied or unavailable. Please allow mic access or upload an audio file.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setError('Audio file must be under 15 MB.');
      return;
    }
    await submitAudioBlob(file, file.name);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="font-mono text-xs font-medium text-blue-700">
              saaras:v4 · sarvam-105b · bulbul:v4-flash
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Voice Learning Studio
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Speak naturally in Marathi, Hindi, English, or regional languages and hear spoken
              answers back.
            </p>
          </div>
        </div>

        {/* Settings Bar */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="voice-lang" className="block text-xs font-medium text-slate-600">
              Spoken Language
            </label>
            <select
              id="voice-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="unknown">Auto-Detect Language</option>
              {SUPPORTED_LANGUAGES.filter((l) => l.ttsSupported).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} — {l.nativeName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="voice-subject" className="block text-xs font-medium text-slate-600">
              Subject Context
            </label>
            <select
              id="voice-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {COLLEGE_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="voice-mode" className="block text-xs font-medium text-slate-600">
              Speech Recognition Mode
            </label>
            <select
              id="voice-mode"
              value={sttMode}
              onChange={(e) => setSttMode(e.target.value as 'transcribe' | 'codemix')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="codemix">Code-Mixed (Hinglish / Minglish)</option>
              <option value="transcribe">Native Script Transcription</option>
            </select>
          </div>

          <div>
            <label htmlFor="voice-speaker" className="block text-xs font-medium text-slate-600">
              Tutor Voice (Bulbul v4 Flash)
            </label>
            <select
              id="voice-speaker"
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {VOICE_SPEAKERS.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Recording Stage */}
        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
          <button
            type="button"
            disabled={processing}
            onClick={isRecording ? stopRecording : startRecording}
            className={`inline-flex h-20 w-20 items-center justify-center rounded-full transition-transform active:scale-95 disabled:opacity-60 cursor-pointer ${
              isRecording
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-blue-700 text-white hover:bg-blue-800'
            }`}
            aria-label={isRecording ? 'Stop recording question' : 'Start recording question'}
          >
            {processing ? (
              <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
            ) : isRecording ? (
              <Square className="h-7 w-7" aria-hidden="true" />
            ) : (
              <Mic className="h-8 w-8" aria-hidden="true" />
            )}
          </button>

          <p className="mt-4 font-display text-lg font-bold text-slate-900">
            {processing
              ? 'Transcribing, reasoning & synthesizing speech...'
              : isRecording
                ? `Listening... ${formatTimer(elapsedSec)} / 00:30`
                : 'Tap the microphone and ask your doubt aloud'}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Example: “मला Binary Search Tree म्हणजे काय ते सोप्या भाषेत समजावून सांग.”
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {isRecording && (
              <button
                type="button"
                onClick={stopRecording}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Finish &amp; Send Audio
              </button>
            )}

            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Audio File (WAV/MP3/WebM)</span>
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileUpload}
                disabled={processing || isRecording}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Results List */}
      <div className="space-y-4">
        {results.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div>
                <span className="font-semibold text-blue-700">Voice Q&amp;A</span>
                <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                <span>{getLanguageName(item.detectedLanguage)}</span>
                <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                <span className="font-mono">
                  {item.models.stt} → {item.models.llm} → {item.models.tts}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">Transcribed Question</p>
              <p className="mt-1 text-base font-medium text-slate-900">{item.transcript}</p>
            </div>

            <div className="mt-4 flex flex-col gap-3 rounded-lg border border-blue-200 bg-blue-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
                <Volume2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <span>Spoken Tutor Answer ({item.speaker})</span>
              </div>
              <audio controls src={item.audioUrl} className="h-10 w-full sm:w-80" />
            </div>

            <div className="mt-5">
              <MarkdownRenderer content={item.answer} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
