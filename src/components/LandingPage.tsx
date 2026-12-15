import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  Globe,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Mic,
  Volume2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { SUPPORTED_LANGUAGES } from '../types';

interface LandingPageProps {
  onNavigateAuth: (mode: 'login' | 'register') => void;
  onDemoLogin: () => Promise<void>;
  demoLoading: boolean;
}

const HERO_IMG = '/src/assets/images/hero_edumitra_study_1797330323261.jpg';
const VOICE_IMG = '/src/assets/images/feature_multilingual_voice_1797330323334.jpg';
const NOTES_IMG = '/src/assets/images/feature_smart_notes_1797330324910.jpg';

const ResilientImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}> = ({ src, alt, className = '', fallbackTitle }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-white to-slate-100 p-8 text-center ${className}`}
      >
        <GraduationCap className="mb-3 h-10 w-10 text-blue-700" aria-hidden="true" />
        <p className="font-display text-base font-semibold text-slate-800">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigateAuth,
  onDemoLogin,
  demoLoading,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            EduMitra AI
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#features"
              className="hover:text-blue-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#languages"
              className="hover:text-blue-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <a
              href="#workflow"
              className="hover:text-blue-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#architecture"
              className="hover:text-blue-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-14 lg:py-20">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col justify-between lg:col-span-6"
              >
                <div>
                  <p className="text-sm font-medium text-blue-700">
                    Personal Multilingual Learning Assistant
                  </p>
                  <h1
                    className="mt-3 font-display font-bold tracking-tight text-slate-900"
                    style={{
                      fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                      lineHeight: 1.08,
                      textWrap: 'balance',
                    }}
                  >
                    Master college subjects in the language you think in.
                  </h1>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                    Ask tough academic questions, speak in Marathi, Hindi, or English, turn scanned
                    handouts into revision notes, and test yourself with instant quizzes powered by
                    Sarvam AI.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onNavigateAuth('register')}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Create Student Account</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={onDemoLogin}
                      disabled={demoLoading}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{demoLoading ? 'Preparing Workspace...' : 'Try Demo Workspace'}</span>
                    </button>
                  </div>
                </div>

                <div className="mt-10 border-t border-slate-200 pt-5 text-xs font-medium text-slate-500">
                  <span>Sarvam-105B Reasoning</span>
                  <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                  <span>Saaras v4 Speech Recognition</span>
                  <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                  <span>Bulbul v4 Flash Voice</span>
                  <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                  <span>Sarvam Vision OCR</span>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6"
              >
                <div className="h-full min-h-[320px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <ResilientImage
                    src={HERO_IMG}
                    alt="Indian college student studying engineering textbooks with laptop and handwritten notes in a sunlit library"
                    fallbackTitle="EduMitra AI Study Workspace"
                    className="h-full w-full object-cover"
                  />
                </div>
              </motion.div>
            </div>

            {/* Full-width 4-column metric strip below hero split */}
            <div className="mt-12 grid grid-cols-2 gap-6 border-t border-slate-200 pt-8 md:grid-cols-4">
              <div>
                <p className="font-mono text-2xl font-semibold text-blue-700 tabular-nums">5 APIs</p>
                <p className="mt-1 text-sm text-slate-600">
                  Official Sarvam models integrated server-side
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-blue-700 tabular-nums">16+ Languages</p>
                <p className="mt-1 text-sm text-slate-600">
                  Marathi, Hindi, Tamil, Telugu, Bengali &amp; more
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-blue-700 tabular-nums">5 Formats</p>
                <p className="mt-1 text-sm text-slate-600">
                  Short notes, definitions, key points, summaries &amp; revision
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-blue-700 tabular-nums">100% Private</p>
                <p className="mt-1 text-sm text-slate-600">
                  Authenticated student workspaces with saved history
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section id="features" className="mx-auto max-w-7xl px-6 py-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-blue-700">Core Capabilities</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
              Six connected study tools built for real college coursework
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every module routes through secure server endpoints directly to official Sarvam AI
              models—so answers, translations, audio, and extracted notes work seamlessly together.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 01. AI Study Assistant */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>01. AI Study Assistant</span>
                  <span className="font-mono text-blue-700">sarvam-105b</span>
                </div>
                <div className="mt-5 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <BookOpen className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
                  Step-by-step explanations with relatable examples
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Ask doubts in Data Structures, Operating Systems, Physics, Economics, or Biology.
                  Receive intuition first, followed by structured breakdowns, Indian academic
                  analogies, and exam tips.
                </p>
              </div>
              <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
                Follow-up conversation memory · Listen aloud via Bulbul v4 Flash
              </div>
            </div>

            {/* 02. Voice Learning Studio */}
            <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-2 lg:col-span-7">
              <div className="flex flex-col justify-between p-7">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>02. Voice Learning</span>
                    <span className="font-mono text-blue-700">saaras:v4 + bulbul:v4-flash</span>
                  </div>
                  <div className="mt-5 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Mic className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
                    Speak in Marathi, Hindi, or English—hear instant answers
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    Record your question directly in the browser. Saaras v4 transcribes even
                    code-mixed speech accurately, Sarvam-105B prepares the answer, and Bulbul v4
                    Flash speaks it back naturally.
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-2 text-xs font-medium text-blue-700">
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>7 expressive EdTech &amp; conversational voice personas</span>
                </div>
              </div>
              <div className="min-h-[240px] bg-slate-100">
                <ResilientImage
                  src={VOICE_IMG}
                  alt="Acoustic wave diagrams and Indian script typography representing multilingual voice tutoring"
                  fallbackTitle="Multilingual Voice Loop"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* 03. Smart Notes Generator + Sarvam Vision */}
            <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-2 lg:col-span-7">
              <div className="min-h-[240px] bg-slate-100">
                <ResilientImage
                  src={NOTES_IMG}
                  alt="Organized college study notes with diagrams and cobalt ink annotations"
                  fallbackTitle="Smart Study Notes"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-between p-7">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>03. Smart Notes &amp; OCR</span>
                    <span className="font-mono text-blue-700">sarvam-vision-v1</span>
                  </div>
                  <div className="mt-5 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
                    Turn scanned PDFs &amp; photos into 5-part study kits
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    Upload printed handouts, handwritten pages, or textbook PDFs. Sarvam Vision
                    extracts clean text and tables, then Sarvam-105B builds short notes, definitions,
                    key points, summaries, and revision notes.
                  </p>
                </div>
                <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  PDF, PNG, JPG, TXT &amp; MD · Saved directly to your library
                </div>
              </div>
            </div>

            {/* 04 & 05 & 06 Stacked */}
            <div className="grid grid-cols-1 gap-6 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>04. Language Translator</span>
                  <span className="font-mono text-blue-700">sarvam-translate:v1</span>
                </div>
                <div className="mt-3 flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Globe className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      Translate textbooks across Indian languages
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Convert formal lecture definitions or colloquial explanations across 16+
                      languages while preserving meaning and terminology.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>05. AI Quiz Generator &amp; 06. Dashboard</span>
                  <span className="font-mono text-blue-700">Auto-Graded</span>
                </div>
                <div className="mt-3 flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <HelpCircle className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      Practice MCQs from your own notes &amp; track scores
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Generate timed-style quizzes from any saved note or topic, get instant
                      explanations for every option, and review your progress in the dashboard.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Supported Indian Languages */}
        <section id="languages" className="border-y border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-sm font-semibold text-blue-700">Regional Language Coverage</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
                  Built natively for India&apos;s classrooms
                </h2>
              </div>
              <p className="max-w-md text-sm text-slate-600">
                Switch your study language anytime across tutoring, note generation, translation,
                and voice interaction.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {SUPPORTED_LANGUAGES.slice(0, 12).map((lang) => (
                <div
                  key={lang.code}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3"
                >
                  <p className="font-display text-sm font-semibold text-slate-900">{lang.name}</p>
                  <p className="mt-0.5 text-sm text-blue-700">{lang.nativeName}</p>
                  <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                    {lang.code} · {lang.ttsSupported ? 'Text + Voice' : 'Text + Translate'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="mx-auto max-w-7xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-blue-700">Student Workflow</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
              From uploaded syllabus to exam readiness in minutes
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="font-mono text-xs font-semibold text-blue-700">STEP 01</p>
              <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                Upload or Ask in Your Language
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Upload lecture PDFs or notebook photos for Sarvam Vision extraction, or ask a voice
                question in Marathi, Hindi, or English.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="font-mono text-xs font-semibold text-blue-700">STEP 02</p>
              <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                Generate Structured Revision Kits
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Sarvam-105B converts raw pages into short notes, key definitions, bulleted takeaways,
                summaries, and exam revision sheets.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="font-mono text-xs font-semibold text-blue-700">STEP 03</p>
              <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                Quiz, Listen &amp; Review Progress
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Launch an AI-generated MCQ test directly from your saved notes, listen to audio
                explanations, and inspect accuracy trends on your dashboard.
              </p>
            </div>
          </div>
        </section>

        {/* Architecture & Security */}
        <section id="architecture" className="border-t border-slate-200 bg-slate-900 py-16 text-white">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="text-sm font-semibold text-blue-400">Production Architecture</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                  Secure server-side Sarvam AI proxy &amp; authenticated records
                </h2>
                <p className="mt-3 text-base leading-relaxed text-slate-300">
                  Your Sarvam subscription key stays strictly on the Node.js Express server via
                  environment variables—never bundled into browser JavaScript. Every student account
                  uses salted scrypt password hashing and signed Bearer sessions.
                </p>
                <div className="mt-7 flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('register')}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500 cursor-pointer"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    <span>Open Student Dashboard</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
                {[
                  {
                    model: 'sarvam-105b',
                    role: 'Academic Q&A, Smart Notes & Quiz Generation',
                  },
                  {
                    model: 'saaras:v4',
                    role: 'Multilingual Speech-to-Text & Code-Mix ASR',
                  },
                  {
                    model: 'bulbul:v4-flash',
                    role: 'Expressive Neural Text-to-Speech Playback',
                  },
                  {
                    model: 'sarvam-translate:v1',
                    role: '23-Language Educational Text Translation',
                  },
                  {
                    model: 'sarvam-vision-v1',
                    role: 'Document AI OCR for PDFs & Handwritten Notes',
                  },
                  {
                    model: 'Express + Scrypt Auth',
                    role: 'Validated Uploads, Bearer Tokens & User Isolation',
                  },
                ].map((item) => (
                  <div
                    key={item.model}
                    className="rounded-lg border border-slate-800 bg-slate-800/60 p-4"
                  >
                    <p className="font-mono text-xs font-semibold text-blue-400">{item.model}</p>
                    <p className="mt-1 text-sm text-slate-200">{item.role}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-sm text-slate-500 sm:flex-row">
          <p className="font-display font-semibold text-slate-900">EduMitra AI</p>
          <p>Multilingual Learning Assistant powered by Official Sarvam AI APIs</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="hover:text-blue-700 transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('register')}
              className="hover:text-blue-700 transition-colors cursor-pointer"
            >
              Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
