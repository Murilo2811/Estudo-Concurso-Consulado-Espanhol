/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Routine {
  title: string;
  desc: string;
  steps: string[];
  timeline?: string;
  legalBasis?: string;
  examNotes?: string;
}

export interface ConsularTip {
  title: string;
  content: string;
  relevance?: string; // e.g. "Alta", "Média", "Fundamental para prova oral"
}

export interface Question {
  id: string;
  questionPt: string;
  questionEs: string;
  optionsPt: string[];
  optionsEs: string[];
  correctIndex: number;
  explanationPt: string;
  explanationEs: string;
  category: string;
}

export interface ConsularArea {
  id: string;
  namePt: string;
  nameEs: string;
  icon: string; // Lucide icon identifier
  summaryPt: string;
  summaryEs: string;
  routinesPt: Routine[];
  routinesEs: Routine[];
  tipsPt: ConsularTip[];
  tipsEs: ConsularTip[];
  questions: Question[];
}

export interface DatabaseSchema {
  areas: ConsularArea[];
  lastUpdated: string;
  sources: Array<{ title: string; url: string }>;
}

export interface UserProgress {
  completedAreas: string[];
  quizHistory: Array<{
    date: string;
    category: string;
    score: number;
    total: number;
  }>;
  streak: number;
  lastActive: string;
}
