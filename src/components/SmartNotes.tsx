import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  FileText,
  HelpCircle,
  Loader2,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { api } from '../api';
import { getLanguageName, SUPPORTED_LANGUAGES, type NoteRecord } from '../types';

interface SmartNotesProps {
  defaultLanguage: string;
  onRecordSaved: () => void;
  onCreateQuizFromNote: (note: NoteRecord) => void;
}

type NoteSectionTab = 'shortNotes' | 'definitions' | 'keyPoints' | 'summary' | 'revisionNotes' | 'raw';

export const SmartNotes: React.FC<SmartNotesProps> = ({
  defaultLanguage,
  onRecordSaved,
  onCreateQuizFromNote,
}) => {
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState(defaultLanguage || 'en-IN');
  const [textInput, setTextInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [generatedNote, setGeneratedNote] = useState<NoteRecord | null>(null);
  const [activeTab, setActiveTab] = useState<NoteSectionTab>('shortNotes');
  const [speaking, setSpeaking] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setError('Uploaded study file must be under 25 MB.');
      return;
    }
    setError(null);
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && textInput.trim().length < 30) {
      setError('Upload a PDF/image/text document or paste at least 30 characters of lecture notes.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const formData = new FormData();
      if (selectedFile) formData.append('file', selectedFile);
      formData.append('title', title.trim());
      formData.append('language', language);
      formData.append('text', textInput.trim());

      const res = await api.generateNotes(formData);
      setGeneratedNote(res.note);
      setActiveTab('shortNotes');
      onRecordSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate smart study notes.');
    } finally {
      setLoading(false);
    }
  };

  const handleListenSummary = async () => {
    if (!generatedNote) return;
    if (playing && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlaying(false);
      return;
    }

    setSpeaking(true);
    setError(null);
    try {
      const textToRead =
        activeTab === 'summary'
          ? generatedNote.summary
          : activeTab === 'revisionNotes'
            ? generatedNote.revisionNotes
            : generatedNote.shortNotes;

      const tts = await api.speakText({
        text: textToRead,
        language: generatedNote.language,
      });
      const audio = new Audio(`data:${tts.mimeType};base64,${tts.audioBase64}`);
      audioRef.current = audio;
      setPlaying(true);
      audio.onended = () => setPlaying(false);
      audio.onerror = () => setPlaying(false);
      await audio.play();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not synthesize audio for notes.');
    } finally {
      setSpeaking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <p className="font-mono text-xs font-medium text-blue-700">
          sarvam-vision-v1 · sarvam-105b
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
          Smart Notes Generator
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload printed PDFs, handwritten notebook photos, or lecture text. Sarvam Vision extracts
          the text and Sarvam-105B creates 5 exam-ready study formats.
        </p>

        <form onSubmit={handleGenerate} className="mt-6 space-y-5 border-t border-slate-100 pt-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="notes-title" className="block text-sm font-medium text-slate-700">
                Chapter / Topic Title
              </label>
              <input
                id="notes-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Unit 3: Process Synchronization & Semaphores"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="notes-language" className="block text-sm font-medium text-slate-700">
                Output Notes Language
              </label>
              <select
                id="notes-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} — {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* File Drop / Picker */}
            <div className="lg:col-span-5">
              <span className="block text-sm font-medium text-slate-700">
                Upload Study Document (Sarvam Vision OCR)
              </span>
              <label className="mt-1.5 flex min-h-[140px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/30 cursor-pointer">
                <Upload className="h-6 w-6 text-blue-700" aria-hidden="true" />
                <span className="mt-2 text-sm font-semibold text-slate-800">
                  {selectedFile ? selectedFile.name : 'Choose PDF, PNG, JPG, TXT, or MD'}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  {selectedFile
                    ? `${(selectedFile.size / 1024).toFixed(1)} KB · Click to replace`
                    : 'Printed slides, textbook scans & handwritten notes (max 25 MB)'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.tiff,.tif,.txt,.md"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {selectedFile && (
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="mt-2 text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  Remove uploaded file
                </button>
              )}
            </div>

            {/* Direct Text Input */}
            <div className="lg:col-span-7">
              <label htmlFor="notes-raw-text" className="block text-sm font-medium text-slate-700">
                Or Paste Lecture Notes / Syllabus Text
              </label>
              <textarea
                id="notes-raw-text"
                rows={5}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Paste textbook paragraphs, classroom notes, or supplementary context here..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Generates: Short Notes · Important Definitions · Key Points · Summary · Revision Notes
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Extracting &amp; Generating Notes...</span>
                </>
              ) : (
                <>
                  <BookMarked className="h-4 w-4" aria-hidden="true" />
                  <span>Generate Smart Notes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Output Study Kit */}
      {generatedNote && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-medium text-slate-500">
                <span>Source: {generatedNote.sourceFileName}</span>
                <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                <span>{getLanguageName(generatedNote.language)}</span>
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                {generatedNote.title}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleListenSummary}
                disabled={speaking}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
              >
                {speaking ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Preparing Audio...</span>
                  </>
                ) : playing ? (
                  <>
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                    <span>Listen</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onCreateQuizFromNote(generatedNote)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quiz From These Notes</span>
              </button>
            </div>
          </div>

          {/* 5-Section Segmented Tabs */}
          <div className="mt-5 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['shortNotes', 'Short Notes'],
                ['definitions', 'Important Definitions'],
                ['keyPoints', 'Key Points'],
                ['summary', 'Summary'],
                ['revisionNotes', 'Revision Notes'],
                ['raw', 'Extracted Source'],
              ] as Array<[NoteSectionTab, string]>
            ).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tabKey
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-6">
            {activeTab === 'shortNotes' && (
              <div className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700">
                {generatedNote.shortNotes}
              </div>
            )}

            {activeTab === 'definitions' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {generatedNote.definitions.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <p className="font-display text-sm font-bold text-blue-800">{item.term}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">{item.definition}</p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'keyPoints' && (
              <ul className="space-y-2.5">
                {generatedNote.keyPoints.map((pt, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-800"
                  >
                    <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>
            )}

            {activeTab === 'summary' && (
              <div className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700">
                {generatedNote.summary}
              </div>
            )}

            {activeTab === 'revisionNotes' && (
              <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-5 whitespace-pre-line text-[15px] leading-relaxed text-slate-800">
                {generatedNote.revisionNotes}
              </div>
            )}

            {activeTab === 'raw' && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Extracted Study Text</span>
                </div>
                <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-700">
                  {generatedNote.extractedText}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
