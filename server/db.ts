import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  college: string;
  branch: string;
  preferredLanguage: string;
  passwordHash: string;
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

interface DatabaseSchema {
  users: UserRecord[];
  questions: QuestionRecord[];
  notes: NoteRecord[];
  quizzes: QuizRecord[];
  translations: TranslationRecord[];
  voiceSessions: VoiceSessionRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'edumitra-db.json');

const EMPTY_DB: DatabaseSchema = {
  users: [],
  questions: [],
  notes: [],
  quizzes: [],
  translations: [],
  voiceSessions: [],
};

let writeQueue: Promise<void> = Promise.resolve();

function ensureStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(EMPTY_DB, null, 2), 'utf-8');
  }
}

export function readDb(): DatabaseSchema {
  ensureStore();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : [],
      translations: Array.isArray(parsed.translations) ? parsed.translations : [],
      voiceSessions: Array.isArray(parsed.voiceSessions) ? parsed.voiceSessions : [],
    };
  } catch {
    return { ...EMPTY_DB };
  }
}

export async function mutateDb<T>(mutator: (db: DatabaseSchema) => T): Promise<T> {
  let result!: T;
  const task = writeQueue.then(() => {
    const db = readDb();
    result = mutator(db);
    ensureStore();
    const tmpPath = path.join(DATA_DIR, `edumitra-db.${crypto.randomBytes(6).toString('hex')}.tmp`);
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tmpPath, DB_FILE);
  });
  writeQueue = task.catch(() => {});
  await task;
  return result;
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}
