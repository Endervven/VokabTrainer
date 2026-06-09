import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import * as cheerio from "cheerio";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Initialize Gemini SDK with custom telemetry headers
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API endpoint to scrape Quizlet
  app.post("/api/scrape-quizlet", async (req, res) => {
    let { url } = req.body;
    
    // Extract URL if input contains other text
    const urlMatch = url.match(/(https?:\/\/[^\s]+)/);
    if (urlMatch) {
      url = urlMatch[1];
    }
    
    if (!url || !url.includes("quizlet.com/")) {
      return res.status(400).json({ error: "Invalid Quizlet URL" });
    }

    try {
      console.log(`Scraping URL: ${url}`);
      const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const html = await response.text();
      const $ = cheerio.load(html);

      const vocab: { term: string; definition: string }[] = [];

      // Try to find __NEXT_DATA__ JSON structure
      $('script#__NEXT_DATA__').each((_, element) => {
         try {
           const jsonString = $(element).text();
           const data = JSON.parse(jsonString);
           console.log('Successfully parsed __NEXT_DATA__. Top-level keys:', Object.keys(data));
           
           const models = data?.props?.pageProps?.routeData?.models || [];
           for (const model of models) {
              if (model.terms) {
                 model.terms.forEach((term: any) => {
                     vocab.push({ term: term.word, definition: term.definition });
                 });
              }
           }
         } catch (e) {
           console.error('Error parsing JSON:', e);
         }
      });

      const terms: string[] = [];
      const definitions: string[] = [];
      
      $('.TermText').each((_, element) => {
          const text = $(element).text().trim();
          if (text) {
              if (terms.length === definitions.length) {
                  terms.push(text);
              } else {
                  definitions.push(text);
              }
          }
      });

      for(let i = 0; i < terms.length; i++) {
          if (terms[i] && definitions[i]) {
            vocab.push({ term: terms[i], definition: definitions[i] });
          }
      }

      console.log(`Found ${vocab.length} terms.`);
      res.json({ vocab });
    } catch (error) {
      console.error("Scraping error:", error);
      res.status(500).json({ error: "Failed to fetch vocabulary" });
    }
  });

  // --- NEW GEMINI GRAMMAR & AI STUDY ENDPOINTS (Backend Proxy) ---

  /**
   * Endpoint: Evaluate submitted translations / grammar
   */
  app.post("/api/gemini/grammar-check", async (req, res) => {
    const { term, input, correctDefinition } = req.body;
    if (!term || !input || !correctDefinition) {
      return res.status(400).json({ error: "Missing required properties" });
    }

    try {
      const prompt = `Evaluiere die Antwort des Benutzers beim Übersetzen im Vokabeltrainer.
Vokabel/Begriff: "${term}"
Erwarteter Wörterbucheintrag / Definition: "${correctDefinition}"
Eingegebene Antwort vom Benutzer: "${input}"

Prüfe auf folgendes:
1. Handelt es sich um ein passendes Synonym (z.B. "Freundin" statt "Freund", falls passend zur Vokabel)?
2. Gibt es geringfügige Tippfehler (z.B. Buchstabendreher) die zu verzeihen sind?
3. Stimmt der grammatikalische Fall (z.B. Nominativ, Akkusativ bei Latein) oder die Konjugation überein?
4. Trage eine detaillierte, motivierende, strukturierte Erklärung auf Deutsch in 'feedbackText' ein, um dem Benutzer zu erklären, wie die lateinische Endung oder Vokabelbedeutung zu verstehen ist.
5. Brich die Antwort in 'corrections' auf, um jedes eingegebene Wort einzeln zu beurteilen.

Gib die Antwort im folgendem JSON-Format zurück:
{
  "isCorrect": boolean (true falls Sinn voll getroffen, z.B. Synonym oder kleiner Tippfehler. False bei schwerem Grammatikfehler oder komplett falscher Bedeutung),
  "score": number (Prozent-Bewertung von 0 bis 100),
  "assessment": "perfect" | "improved" | "incorrect",
  "feedbackText": string (Erklärung auf Deutsch über Endungen, Wortwahl, Kasus, Person, etc.),
  "corrections": [
    {
      "word": "string (das überprüfte Wort)",
      "status": "correct" | "warning" | "incorrect",
      "comment": "string (Kurzkommentar zur Endung oder Fehlerbeurteilung)",
      "suggestion": "string (Verbesserungsvorschlag)"
    }
  ],
  "translationTip": "string (allgemeiner Hinweis)"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [{ text: prompt }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isCorrect: { type: Type.BOOLEAN },
              score: { type: Type.INTEGER },
              assessment: { type: Type.STRING, enum: ["perfect", "improved", "incorrect"] },
              feedbackText: { type: Type.STRING },
              corrections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    status: { type: Type.STRING, enum: ["correct", "warning", "incorrect"] },
                    comment: { type: Type.STRING },
                    suggestion: { type: Type.STRING }
                  },
                  required: ["word", "status", "comment"]
                }
              },
              translationTip: { type: Type.STRING }
            },
            required: ["isCorrect", "score", "assessment", "feedbackText", "corrections"]
          }
        }
      });

      const result = JSON.parse(response.text || "{}");
      res.json(result);
    } catch (error) {
      console.error("Gemini Grammar evaluation error:", error);
      res.status(500).json({ error: "Fehler bei der Grammatikprüfung" });
    }
  });

  /**
   * Endpoint: Create personalized study plan
   */
  app.post("/api/gemini/generate-study-plan", async (req, res) => {
    const { terms } = req.body;
    if (!terms || !Array.isArray(terms)) {
      return res.status(400).json({ error: "Missing or invalid terms data" });
    }

    try {
      const prompt = `Analysiere diese Begriffe und ihren SRS-Status. 
Erstelle einen detaillierten, motivierenden Lernplan im folgenden JSON-Format:
{
  "planDescription": "string (motivierende Beschreibung in Deutsch)",
  "exercises": [
    {
      "question": "string (z.B. Lateinische Vokabel oder Grammatikfrage)",
      "answer": "string (erwartete Antwort)",
      "type": "flashcard" | "typing" | "mcq",
      "setId": "string"
    }
  ]
}
Antworte nur als JSON auf Deutsch. Begriffe: ${JSON.stringify(terms)}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [{ text: prompt }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              planDescription: { type: Type.STRING },
              exercises: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    answer: { type: Type.STRING },
                    type: { type: Type.STRING, enum: ["flashcard", "typing", "mcq"] },
                    setId: { type: Type.STRING }
                  },
                  required: ["question", "answer", "type"]
                }
              }
            },
            required: ["planDescription", "exercises"]
          }
        }
      });

      res.json(JSON.parse(response.text || "{}"));
    } catch (error) {
      console.error("Gemini study plan generation error:", error);
      res.status(500).json({ error: "Lernplanerstellung ist fehlgeschlagen" });
    }
  });

  /**
   * Endpoint: Generate multiple choice smart quiz
   */
  app.post("/api/gemini/generate-smart-quiz", async (req, res) => {
    const { terms } = req.body;
    if (!terms || !Array.isArray(terms)) {
      return res.status(400).json({ error: "Missing/invalid terms" });
    }

    try {
      const prompt = `Generate a German multiple choice quiz with questions for these terms. Provide 4 options and identify the correct index (0-3). Output as JSON:
{
  "questions": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctIndex": number
    }
  ]
}
Terms: ${JSON.stringify(terms)}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [{ text: prompt }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    correctIndex: { type: Type.INTEGER }
                  },
                  required: ["question", "options", "correctIndex"]
                }
              }
            },
            required: ["questions"]
          }
        }
      });

      res.json(JSON.parse(response.text || "{}"));
    } catch (error) {
      console.error("Gemini smart quiz generation error:", error);
      res.status(500).json({ error: "Smart Quiz konnte nicht geladen werden" });
    }
  });

  /**
   * Endpoint: Generate a conjugation/declension table
   */
  app.post("/api/gemini/generate-table", async (req, res) => {
    const { subject } = req.body;
    if (!subject) {
      return res.status(400).json({ error: "Missing subject parameter" });
    }

    try {
      const prompt = `Du bist ein hochentwickelter KI-Lateinlehrer. Generiere eine vollständige, fehlerfreie grammatikalische Konjugations- oder Deklinations-Tabelle für folgendes Thema / Wort: "${subject}".
Antworte exakt im folgendem JSON-Format:
{
  "title": "Aussagekräftiger Titel (z.B. u-Deklination (manus))",
  "description": "Kurze Erklärung auf Deutsch, worum es geht (z.B. Lateinische Endungsformen im Singular & Plural)",
  "cols": ["SpaltenHeader1", "SpaltenHeader2", ...],
  "rows": ["ZeilenHeader1", "ZeilenHeader2", ...],
  "cells": [
    ["wert_zeile0_spalte0", "wert_zeile0_spalte1", ...],
    ["wert_zeile1_spalte0", "wert_zeile1_spalte1", ...]
  ],
  "theme": "indigo" | "emerald" | "sky" | "amber" | "rose" | "violet"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [{ text: prompt }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              theme: { type: Type.STRING, enum: ["indigo", "emerald", "sky", "amber", "rose", "violet"] },
              cols: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              rows: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              cells: {
                type: Type.ARRAY,
                items: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              }
            },
            required: ["title", "description", "cols", "rows", "cells", "theme"]
          }
        }
      });

      res.json(JSON.parse(response.text || "{}"));
    } catch (error) {
      console.error("Gemini table generation error:", error);
      res.status(500).json({ error: "Tabelle konnte nicht generiert werden" });
    }
  });

  /**
   * Endpoint: Extract vocabulary from images
   */
  app.post("/api/gemini/ocr-image", async (req, res) => {
    const { imageBase64, mimeType } = req.body;
    if (!imageBase64 || !mimeType) {
      return res.status(400).json({ error: "Missing image base64 or mime type" });
    }

    try {
      const prompt = "Extract vocabulary from this Latin vocabulary sheet. Return a JSON object with title and an array of terms, where each term has 'term' and 'definition'. Include all Latin forms.";
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          { text: prompt },
          { inlineData: { mimeType, data: imageBase64 } }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              terms: { 
                type: Type.ARRAY, 
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    definition: { type: Type.STRING }
                  },
                  required: ["term", "definition"]
                }
              }
            },
            required: ["terms"]
          }
        }
      });

      res.json(JSON.parse(response.text || "{}"));
    } catch (error) {
      console.error("Gemini image OCR error:", error);
      res.status(500).json({ error: "OCR-Extraktion ist fehlgeschlagen" });
    }
  });

  /**
   * Endpoint: Enhance set translations
   */
  app.post("/api/gemini/enhance-set", async (req, res) => {
    const { terms } = req.body;
    if (!terms || !Array.isArray(terms)) {
      return res.status(400).json({ error: "Missing or invalid terms" });
    }

    try {
      const prompt = `Enhance these vocabulary terms. Make definitions clearer, add synonyms if appropriate. Return JSON. Terms: ${JSON.stringify(terms)}`;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [{ text: prompt }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              terms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    term: { type: Type.STRING },
                    definition: { type: Type.STRING }
                  },
                  required: ["id", "term", "definition"]
                }
              }
            },
            required: ["terms"]
          }
        }
      });

      res.json(JSON.parse(response.text || "{}"));
    } catch (error) {
      console.error("Gemini enhance set error:", error);
      res.status(500).json({ error: "Fehler beim Verbessern des Sets" });
    }
  });

  /**
   * Endpoint: Explain Latin term
   */
  app.post("/api/gemini/explain-term", async (req, res) => {
    const { term, definition } = req.body;
    if (!term) {
      return res.status(400).json({ error: "Missing term" });
    }

    try {
      const prompt = `Explain the Latin word "${term}" (definition: "${definition || ''}") in a pedagogical, brief, and motivating way in German, perhaps adding historical context or grammar/translation examples.`;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [{ text: prompt }]
      });

      res.json({ explanation: response.text || "Keine Erklärung verfügbar." });
    } catch (error) {
      console.error("Gemini explain term error:", error);
      res.status(500).json({ error: "Fehler bei der Vokabelerklärung" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
