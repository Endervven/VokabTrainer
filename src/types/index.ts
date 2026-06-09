/**
 * Shared Type Definitions for Latin Vocab & Grammar Tool
 */

import { User } from 'firebase/auth';

export interface SrsData {
  isKnown?: boolean;
  nextReview?: any; // Can be Firebase Timestamp, Date, or string representation
  interval?: number;
  easeFactor?: number;
  repetitions?: number;
}

export interface Term {
  id: string;
  term: string;
  definition: string;
  srsData?: SrsData;
  setId?: string;
}

export interface GrammarTable {
  id: string;
  title: string;
  description?: string;
  cols: string[];
  rows: string[];
  cells: string[][]; // 2D grid dimensions rows.length x cols.length
  theme?: 'indigo' | 'emerald' | 'sky' | 'amber' | 'rose' | 'violet';
}

export interface VocabularySet {
  id: string;
  title: string;
  description?: string;
  userId: string;
  grammarTables?: GrammarTable[];
}

// Typing Evaluation / Grammar Checking Engine Shapes

export interface GrammarWordAnalysis {
  word: string; // The specific word evaluated
  status: 'correct' | 'warning' | 'incorrect'; // Individual correctness status
  comment: string; // Short explanation of the ending, stem, or tense
  suggestion?: string; // Correct word fallback if incorrect
}

export interface GrammarCheckResponse {
  isCorrect: boolean; // Fully binary result for state handling
  score: number; // Correctness percentile rating (0-100)
  assessment: 'perfect' | 'improved' | 'incorrect'; // Grade bands
  feedbackText: string; // Friendly text summarizing what went well / wrong
  corrections: GrammarWordAnalysis[]; // Detailed breakdown word-by-word
  translationTip?: string; // Additional vocabulary/grammar usage tips
}
