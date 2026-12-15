export interface UserProfile {
  id: string;
  name: string;
  email: string;
  college: string;
  branch: string;
  preferredLanguage: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface QuestionRecord {
  id: string;
  userId: string;
  subject: string;
  question: string;
  answer: string;
  language: string;
  keyTakeaways: string[];
  createdAt: string;
}

export interface DefinitionItem {
  term: string;
  definition: string;
}

export interface NoteRecord {
  id: string;
  userId: string;
  title: string;
  sourceFileName: string;
  extractedText: string;
  shortNotes: string;
  definitions: DefinitionItem[];
  keyPoints: string[];
  summary: string;
  revisionNotes: string;
  language: string;
  createdAt: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizRecord {
  id: string;
  userId: string;
  title: string;
  topic: string;
  language: string;
  questions: QuizQuestion[];
  userAnswers?: number[];
  score?: number;
  totalQuestions: number;
  completedAt?: string;
  createdAt: string;
}

export interface TranslationRecord {
  id: string;
  userId: string;
  sourceText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  model: string;
  createdAt: string;
}

export interface VoiceSessionRecord {
  id: string;
  userId: string;
  transcript: string;
  answer: string;
  language: string;
  mode: string;
  createdAt: string;
}

export interface DashboardData {
  stats: {
    totalQuestions: number;
    totalNotes: number;
    totalQuizzes: number;
    completedQuizzes: number;
    avgAccuracy: number | null;
    totalTranslations: number;
    totalVoiceSessions: number;
  };
  questions: QuestionRecord[];
  notes: NoteRecord[];
  quizzes: QuizRecord[];
  translations: TranslationRecord[];
  voiceSessions: VoiceSessionRecord[];
}

export type WorkspaceTab =
  | 'dashboard'
  | 'assistant'
  | 'voice'
  | 'notes'
  | 'translator'
  | 'quiz';

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  ttsSupported: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en-IN', name: 'English', nativeName: 'English (India)', ttsSupported: true },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', ttsSupported: true },
  { code: 'mr-IN', name: 'Marathi', nativeName: 'मराठी', ttsSupported: true },
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', ttsSupported: true },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', ttsSupported: true },
  { code: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা', ttsSupported: true },
  { code: 'gu-IN', name: 'Gujarati', nativeName: 'ગુજરાતી', ttsSupported: true },
  { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', ttsSupported: true },
  { code: 'ml-IN', name: 'Malayalam', nativeName: 'മലയാളം', ttsSupported: true },
  { code: 'pa-IN', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', ttsSupported: true },
  { code: 'od-IN', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', ttsSupported: true },
  { code: 'as-IN', name: 'Assamese', nativeName: 'অসমীয়া', ttsSupported: false },
  { code: 'ur-IN', name: 'Urdu', nativeName: 'اردو', ttsSupported: false },
  { code: 'sa-IN', name: 'Sanskrit', nativeName: 'संस्कृतम्', ttsSupported: false },
  { code: 'kok-IN', name: 'Konkani', nativeName: 'कोंकणी', ttsSupported: false },
  { code: 'ne-IN', name: 'Nepali', nativeName: 'नेपाली', ttsSupported: false },
];

export const VOICE_SPEAKERS = [
  { id: 'simran_en_edtech', label: 'Simran — EdTech Mentor' },
  { id: 'kalpit_en_edtech', label: 'Kalpit — Academic Tutor' },
  { id: 'aparna_en_edtech', label: 'Aparna — Lecture Companion' },
  { id: 'ritu_en_edtech', label: 'Ritu — Study Guide' },
  { id: 'kavya_hi_conversational', label: 'Kavya — Hindi Conversational' },
  { id: 'shubh_enhi_companion', label: 'Shubh — Bilingual Companion' },
  { id: 'roopa_bn_conversational', label: 'Roopa — Bengali Conversational' },
];

export const COLLEGE_SUBJECTS = [
  'Data Structures & Algorithms',
  'Operating Systems',
  'Database Management Systems',
  'Computer Networks',
  'Engineering Mathematics',
  'Physics & Electronics',
  'Organic & Physical Chemistry',
  'Cell Biology & Genetics',
  'Economics & Commerce',
  'General College Studies',
];

export function getLanguageName(code: string): string {
  const found = SUPPORTED_LANGUAGES.find((l) => l.code === code);
  return found ? `${found.name} (${found.nativeName})` : code;
}
