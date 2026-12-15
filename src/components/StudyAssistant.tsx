import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Loader2,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import { api } from '../api';
import {
  COLLEGE_SUBJECTS,
  getLanguageName,
  SUPPORTED_LANGUAGES,
  type QuestionRecord,
} from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: string;
  subject: string;
  keyTakeaways?: string[];
}

interface StudyAssistantProps {
  defaultLanguage: string;
  onRecordSaved: () => void;
}

const STARTER_PROMPTS = [
  {
    subject: 'Data Structures & Algorithms',
    question: 'Explain Dijkstra’s shortest path algorithm with a step-by-step graph example and time complexity.',
  },
  {
    subject: 'Operating Systems',
    question: 'What is Deadlock in OS? Explain the four Coffman conditions with a real-life analogy.',
  },
  {
    subject: 'Database Management Systems',
    question: 'Explain 1NF, 2NF, 3NF, and BCNF normalization with a student-course table example.',
  },
];

export const StudyAssistant: React.FC<StudyAssistantProps> = ({
  defaultLanguage,
  onRecordSaved,
}) => {
  const [subject, setSubject] = useState(COLLEGE_SUBJECTS[0]);
  const [language, setLanguage] = useState(defaultLanguage || 'en-IN');
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [playingTurnId, setPlayingTurnId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingTurnId(null);
  };

  const handleAsk = async (e?: React.FormEvent, customQuestion?: string, customSubject?: string) => {
    if (e) e.preventDefault();
    const qText = (customQuestion ?? question).trim();
    const qSubj = customSubject ?? subject;
    if (qText.length < 3) {
      setError('Please enter an academic question (at least 3 characters).');
      return;
    }

    setError(null);
    setLoading(true);

    const userTurn: ChatTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: qText,
      language,
      subject: qSubj,
    };

    const nextHistory = turns.map((t) => ({ role: t.role, content: t.content }));
    setTurns((prev) => [...prev, userTurn]);
    if (!customQuestion) setQuestion('');

    try {
      const res = await api.askAssistant({
        question: qText,
        subject: qSubj,
        language,
        history: nextHistory,
      });

      const saved: QuestionRecord = res.record;
      const aiTurn: ChatTurn = {
        id: saved.id,
        role: 'assistant',
        content: saved.answer,
        language: saved.language,
        subject: saved.subject,
        keyTakeaways: saved.keyTakeaways,
      };
      setTurns((prev) => [...prev, aiTurn]);
      onRecordSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reach Sarvam-105B assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = async (turn: ChatTurn) => {
    if (playingTurnId === turn.id) {
      stopAudio();
      return;
    }
    stopAudio();
    setSpeakingTurnId(turn.id);
    setError(null);
    try {
      const tts = await api.speakText({
        text: turn.content,
        language: turn.language,
      });
      const audio = new Audio(`data:${tts.mimeType};base64,${tts.audioBase64}`);
      audioRef.current = audio;
      setPlayingTurnId(turn.id);
      audio.onended = () => setPlayingTurnId(null);
      audio.onerror = () => setPlayingTurnId(null);
      await audio.play();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not synthesize audio.');
    } finally {
      setSpeakingTurnId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium text-blue-700 font-mono">sarvam-105b</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              AI Study Assistant
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Ask any college subject doubt and get intuitive explanations with examples in your
              preferred language.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="study-subject" className="block text-xs font-medium text-slate-600">
                Subject
              </label>
              <select
                id="study-subject"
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
              <label htmlFor="study-language" className="block text-xs font-medium text-slate-600">
                Explanation Language
              </label>
              <select
                id="study-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} — {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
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

      {/* Conversation Area */}
      <div className="rounded-xl border border-slate-200 bg-white">
        {turns.length === 0 ? (
          <div className="p-8 text-center sm:p-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
              Start a study session with EduMitra
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
              Type a concept, equation, or syllabus topic below—or try one of these common college
              questions:
            </p>
            <div className="mt-6 grid grid-cols-1 gap-3 text-left md:grid-cols-3">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.subject}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setSubject(item.subject);
                    handleAsk(undefined, item.question, item.subject);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50/80 p-4 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer"
                >
                  <p className="text-xs font-semibold text-blue-700">{item.subject}</p>
                  <p className="mt-1.5 text-sm leading-snug text-slate-700">{item.question}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={`p-6 ${turn.role === 'user' ? 'bg-slate-50/70' : 'bg-white'}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div>
                    <span className="font-semibold text-slate-800">
                      {turn.role === 'user' ? 'Your Question' : 'EduMitra Tutor'}
                    </span>
                    <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                    <span>{turn.subject}</span>
                    <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                    <span>{getLanguageName(turn.language)}</span>
                  </div>

                  {turn.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => handleSpeak(turn)}
                      disabled={speakingTurnId === turn.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50 disabled:opacity-60 cursor-pointer"
                    >
                      {speakingTurnId === turn.id ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>Generating Audio...</span>
                        </>
                      ) : playingTurnId === turn.id ? (
                        <>
                          <Square className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Stop Audio</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Listen (Bulbul v4)</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="mt-3">
                  {turn.role === 'user' ? (
                    <p className="text-base font-medium text-slate-900">{turn.content}</p>
                  ) : (
                    <MarkdownRenderer content={turn.content} />
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-3 bg-white p-6 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin text-blue-700" aria-hidden="true" />
                <span>Sarvam-105B is preparing a clear explanation with examples...</span>
              </div>
            )}
          </div>
        )}

        {/* Composer */}
        <form onSubmit={(e) => handleAsk(e)} className="border-t border-slate-200 bg-slate-50/50 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="assistant-question-input" className="sr-only">
                Ask your academic question
              </label>
              <textarea
                id="assistant-question-input"
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAsk();
                  }
                }}
                placeholder="Ask a question in English, Hindi, Marathi, or any Indian language..."
                className="w-full resize-none rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Thinking...</span>
                </>
              ) : (
                <>
                  <span>Ask Tutor</span>
                  <Send className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
