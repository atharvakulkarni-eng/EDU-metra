import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  Copy,
  Globe,
  Loader2,
  Square,
  Volume2,
} from 'lucide-react';
import { api } from '../api';
import { getLanguageName, SUPPORTED_LANGUAGES } from '../types';

interface LanguageTranslatorProps {
  defaultLanguage: string;
  onRecordSaved: () => void;
}

export const LanguageTranslator: React.FC<LanguageTranslatorProps> = ({
  defaultLanguage,
  onRecordSaved,
}) => {
  const [sourceLang, setSourceLang] = useState('en-IN');
  const [targetLang, setTargetLang] = useState(
    defaultLanguage && defaultLanguage !== 'en-IN' ? defaultLanguage : 'mr-IN',
  );
  const [mode, setMode] = useState<'formal' | 'modern-colloquial' | 'code-mixed'>('formal');
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [detectedSource, setDetectedSource] = useState<string | null>(null);
  const [usedModel, setUsedModel] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleSwap = () => {
    if (sourceLang === 'auto') return;
    const prevSource = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(prevSource);
    if (translatedText) {
      setSourceText(translatedText);
      setTranslatedText(sourceText);
    }
  };

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceText.trim()) {
      setError('Enter educational text or textbook paragraphs to translate.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await api.translate({
        text: sourceText.trim(),
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        mode,
      });
      setTranslatedText(res.record.translatedText);
      setDetectedSource(res.detectedSourceLanguage);
      setUsedModel(res.model);
      onRecordSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Translation request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    await navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleListen = async () => {
    if (!translatedText) return;
    if (playing && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlaying(false);
      return;
    }
    setSpeaking(true);
    setError(null);
    try {
      const tts = await api.speakText({
        text: translatedText,
        language: targetLang,
      });
      const audio = new Audio(`data:${tts.mimeType};base64,${tts.audioBase64}`);
      audioRef.current = audio;
      setPlaying(true);
      audio.onended = () => setPlaying(false);
      audio.onerror = () => setPlaying(false);
      await audio.play();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Speech playback unavailable for this text.');
    } finally {
      setSpeaking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="font-mono text-xs font-medium text-blue-700">sarvam-translate:v1</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Academic Language Translator
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Translate textbook concepts, definitions, and study notes accurately across Indian
              languages.
            </p>
          </div>

          <div>
            <label htmlFor="trans-mode" className="block text-xs font-medium text-slate-600">
              Translation Style
            </label>
            <select
              id="trans-mode"
              value={mode}
              onChange={(e) =>
                setMode(e.target.value as 'formal' | 'modern-colloquial' | 'code-mixed')
              }
              className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="formal">Formal Academic (23 Languages · Sarvam Translate)</option>
              <option value="modern-colloquial">Modern Conversational (Mayura)</option>
              <option value="code-mixed">Code-Mixed Student Style (Mayura)</option>
            </select>
          </div>
        </div>

        {/* Language Controls */}
        <form onSubmit={handleTranslate} className="mt-6 border-t border-slate-100 pt-5">
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="src-lang" className="block text-xs font-medium text-slate-600">
                Source Language
              </label>
              <select
                id="src-lang"
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="auto">Auto-Detect Language</option>
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} — {l.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              disabled={sourceLang === 'auto'}
              title="Swap source and target languages"
              className="inline-flex h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex-1">
              <label htmlFor="tgt-lang" className="block text-xs font-medium text-slate-600">
                Target Language
              </label>
              <select
                id="tgt-lang"
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} — {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Source Box */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <label htmlFor="source-text" className="font-medium text-slate-700">
                  Original Content
                </label>
                <span className="font-mono tabular-nums">{sourceText.length} / 8000</span>
              </div>
              <textarea
                id="source-text"
                rows={8}
                maxLength={8000}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Paste a paragraph from your textbook, syllabus, or study notes..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {/* Translated Box */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium text-slate-700">
                  Translated Output
                  {detectedSource && usedModel ? ` · ${getLanguageName(detectedSource)} (${usedModel})` : ''}
                </span>
                <div className="flex items-center gap-2">
                  {translatedText && (
                    <>
                      <button
                        type="button"
                        onClick={handleListen}
                        disabled={speaking}
                        className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        {speaking ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : playing ? (
                          <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{playing ? 'Stop' : 'Listen'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-blue-700 cursor-pointer"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-1.5 min-h-[212px] w-full rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-sm leading-relaxed text-slate-900 whitespace-pre-wrap">
                {loading ? (
                  <div className="flex h-36 items-center justify-center gap-2 text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-700" aria-hidden="true" />
                    <span>Translating with Sarvam Translate...</span>
                  </div>
                ) : translatedText ? (
                  translatedText
                ) : (
                  <span className="text-slate-400">
                    Your translated study material will appear here.
                  </span>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={loading || !sourceText.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Translating...</span>
                </>
              ) : (
                <>
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>Translate Content</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
