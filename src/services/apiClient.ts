import { GrammarCheckResponse, GrammarTable } from '../types';

/**
 * Frontend client service to invoke backend API routes.
 * This completely keeps GEMINI_API_KEY secure on the server.
 */
export const apiClient = {
  /**
   * Scrapes Quizlet flashcards given a URL.
   */
  async scrapeQuizlet(url: string): Promise<{ term: string; definition: string }[]> {
    const response = await fetch('/api/scrape-quizlet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (!response.ok) {
      throw new Error('Fehler beim Abrufen der Quizlet-Vokabeln.');
    }
    const data = await response.json();
    return data.vocab || [];
  },

  /**
   * Passes userInput and correctAnswers to our robust Gemini Grammar Engine on the server.
   */
  async checkGrammar(term: string, input: string, correctDefinition: string): Promise<GrammarCheckResponse> {
    try {
      const response = await fetch('/api/gemini/grammar-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ term, input, correctDefinition }),
      });
      if (!response.ok) {
        throw new Error('Server returned error status');
      }
      return await response.json();
    } catch (e) {
      console.warn('Backend Grammar Engine failed, falling back to basic matching:', e);
      // Fallback: Perform client-side lower-case matching
      const targetList = correctDefinition.split(',').map(s => s.trim().toLowerCase());
      const cleanInput = input.trim().toLowerCase();
      const match = targetList.includes(cleanInput);
      return {
        isCorrect: match,
        score: match ? 100 : 0,
        assessment: match ? 'perfect' : 'incorrect',
        feedbackText: match 
          ? 'Perfekt übersetzt!' 
          : `Fast geschafft! Die erwartete Übersetzung war: ${correctDefinition}`,
        corrections: [
          {
            word: input,
            status: match ? 'correct' : 'incorrect',
            comment: match ? 'Richtig gelöst.' : 'Keine genaue Übereinstimmung mit dem Wörterbucheintrag.',
            suggestion: targetList[0]
          }
        ]
      };
    }
  },

  /**
   * Generates a structural language plan by querying server-side Gemini.
   */
  async generateStudyPlan(userId: string, terms: any[]): Promise<any> {
    const response = await fetch('/api/gemini/generate-study-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, terms }),
    });
    if (!response.ok) {
      throw new Error('Fehler bei der Generierung des Lernplans.');
    }
    return await response.json();
  },

  /**
   * Generates a multiple-choice smart quiz.
   */
  async generateSmartQuiz(terms: any[]): Promise<any> {
    const response = await fetch('/api/gemini/generate-smart-quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ terms }),
    });
    if (!response.ok) {
      throw new Error('Fehler bei der Generierung des Quizzes.');
    }
    return await response.json();
  },

  /**
   * Generates an interactive conjugation or declension grammatical table
   */
  async generateGrammarTable(subject: string): Promise<any> {
    const response = await fetch('/api/gemini/generate-table', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject }),
    });
    if (!response.ok) {
      throw new Error('Fehler bei der Tabellengenerierung.');
    }
    return await response.json();
  },

  /**
   * Translates visual sheets/sheets using Gemini Vision OCR
   */
  async ocrImage(imageBase64: string, mimeType: string): Promise<any> {
    const response = await fetch('/api/gemini/ocr-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType })
    });
    if (!response.ok) {
      throw new Error('Fehler bei der OCR-Bildverarbeitung.');
    }
    return await response.json();
  },

  /**
   * Prompts Gemini to enhance translation lists with optimized syntax and clarity
   */
  async enhanceSet(terms: any[]): Promise<any> {
    const response = await fetch('/api/gemini/enhance-set', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ terms })
    });
    if (!response.ok) {
      throw new Error('Fehler bei der KI-Vokabeloptimierung.');
    }
    return await response.json();
  },

  /**
   * Gets a pedagogical, high-relevance description of a Latin grammatical target
   */
  async explainTerm(term: string, definition: string): Promise<string> {
    const response = await fetch('/api/gemini/explain-term', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ term, definition })
    });
    if (!response.ok) {
      throw new Error('Fehler beim Abrufen der Vokabelerklärung.');
    }
    const data = await response.json();
    return data.explanation || 'Keine Erklärung verfügbar.';
  }
};
