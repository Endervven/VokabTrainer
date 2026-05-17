import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import * as cheerio from "cheerio";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
          
          if (data.props && data.props.pageProps) {
              console.log('Available keys in pageProps:', Object.keys(data.props.pageProps));
          }
          
          // Locate the terms within the parsed JSON structure
          // This path might need to be adjusted based on the actual Quizlet set structure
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

      // Based on typical Quizlet structure, terms are often in a wrapper:
      // <div class="SetPageTerm-content">...</div>
      // We can try extracting all terms and all definitions separately and pairing them.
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
