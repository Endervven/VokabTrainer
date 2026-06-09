import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { audio } from '../../services/audioService';
import { apiClient } from '../../services/apiClient';
import { GrammarCheckResponse } from '../../types';
import { Sparkles, HelpCircle, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react';

export default function TypingMode({ vocab, onReviewTerm }: { vocab: { id: string; term: string; definition: string; srsData?: { isKnown: boolean } }[], onReviewTerm?: (item: any, quality: number) => void }) {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<'correct' | 'incorrect' | null>(null);
  
  // AI Grammar Engine States
  const [isAiMode, setIsAiMode] = useState(true);
  const [gradingProgress, setGradingProgress] = useState(false);
  const [aiReport, setAiReport] = useState<GrammarCheckResponse | null>(null);

  // Freeze the vocabulary list inside a local state for the active study session
  // This guarantees that elements do not shuffle or change indexes mid-quiz
  const [sessionVocab] = useState(() => [...vocab]);

  if (sessionVocab.length === 0) return <div className="text-center p-8 bg-white/5 rounded-3xl">No terms to show.</div>;

  const card = sessionVocab[index];
  if (!card) return <div className="text-center p-8 bg-white/5 rounded-3xl">Loading...</div>;

  const check = async () => {
      if (!input.trim()) return;

      if (isAiMode) {
          setGradingProgress(true);
          try {
              const report = await apiClient.checkGrammar(card.term, input, card.definition);
              setAiReport(report);
              if (report.isCorrect) {
                  setResult('correct');
                  audio.playSuccess();
                  const isHighPerf = localStorage.getItem('high_performance_mode') === 'true';
                  if (!isHighPerf) {
                      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
                  }
                  // Grade quality based on score
                  const quality = report.score >= 90 ? 5 : 4;
                  if (onReviewTerm) onReviewTerm(card, quality);
              } else {
                  setResult('incorrect');
                  audio.playFailure();
                  if (onReviewTerm) onReviewTerm(card, 2);
              }
          } catch (e) {
              console.error("AI grading failed, resorting to static match:", e);
              performStaticCheck();
          } finally {
              setGradingProgress(false);
          }
      } else {
          performStaticCheck();
      }
  };

  const performStaticCheck = () => {
      const answers = card.definition.split(',').map(s => s.trim().toLowerCase());
      if (answers.includes(input.trim().toLowerCase())) {
          setResult('correct');
          audio.playSuccess();
          const isHighPerf = localStorage.getItem('high_performance_mode') === 'true';
          if (!isHighPerf) {
              confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
          }
          if(onReviewTerm) onReviewTerm(card, 5); // 5 for perfect
      } else {
          setResult('incorrect');
          audio.playFailure();
          if(onReviewTerm) onReviewTerm(card, 2); // 2 for incorrect
      }
  };

  const handleNext = () => {
      audio.playClick();
      setInput('');
      setResult(null);
      setAiReport(null);
      setIndex((index + 1) % sessionVocab.length);
  };

  const handleSkip = () => {
      audio.playClick();
      setInput('');
      setResult(null);
      setAiReport(null);
      setIndex((index + 1) % sessionVocab.length);
  };

  return (
    <motion.div 
        key={index}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="flex flex-col items-center gap-6 w-full max-w-xl mx-auto glass p-8 rounded-3xl"
        id={`typing-mode-card-${index}`}
    >
      <div className="w-full flex items-center justify-between pointer-events-auto select-none gap-2">
        <span className="text-xs font-mono font-bold text-slate-500 uppercase">Schreiben</span>
        
        {/* Toggle AI mode button */}
        <button 
          type="button" 
          onClick={() => setIsAiMode(!isAiMode)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold tracking-wider transition-all duration-300 ${isAiMode ? 'bg-indigo-500/25 border border-indigo-500/25 text-indigo-300' : 'bg-white/5 border border-white/5 text-slate-400'}`}
        >
          <Sparkles className={`w-3 h-3 ${isAiMode ? 'text-indigo-300 animate-pulse' : 'text-slate-400'}`} />
          <span>KI-Bewertung</span>
          {isAiMode ? <ToggleRight className="w-4 h-4 text-indigo-400 shrink-0" /> : <ToggleLeft className="w-4 h-4 text-slate-400 shrink-0" />}
        </button>
      </div>

      <h3 className="text-3xl font-bold text-white mb-2 font-sans tracking-tight">{card.term}</h3>
      
      <motion.input 
        animate={result === 'incorrect' ? { x: [-10, 10, -10, 10, 0] } : {}}
        transition={{ duration: 0.4 }}
        value={input} 
        onChange={(e) => {setInput(e.target.value); if (result) { setResult(null); setAiReport(null); }}}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (!result && !gradingProgress) {
              check();
            } else if (result) {
              handleNext();
            }
          }
        }}
        className={`w-full bg-black/40 border-2 rounded-2xl px-6 py-5 text-xl font-medium focus:outline-none transition-colors ${!result ? 'border-indigo-500/20 focus:border-indigo-500' : result === 'correct' ? 'border-green-500/65' : 'border-rose-500'}`}
        placeholder="Übersetzung eingeben..."
        readOnly={!!result || gradingProgress}
      />

       <div className='flex gap-4 w-full justify-center'>
         {!result ? (
            <motion.button 
              whileHover={{scale: 1.02}} 
              whileTap={{scale: 0.98}} 
              onClick={check} 
              disabled={gradingProgress || !input.trim()}
              className="px-8 py-4.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:pointer-events-none rounded-2xl font-bold text-base transition-all flex items-center gap-2 text-white"
            >
              {gradingProgress ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Grammar Engine prüft...</span>
                </>
              ) : (
                <>
                  <span>Überprüfen</span>
                  <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono text-indigo-300 bg-indigo-900 border border-indigo-500/30 rounded">Enter</kbd>
                </>
              )}
            </motion.button>
         ) : (
            <motion.button 
              whileHover={{scale: 1.02}} 
              whileTap={{scale: 0.98}} 
              onClick={handleNext} 
              className="px-8 py-4.5 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-bold text-base transition-all flex items-center gap-2 text-white"
            >
              <span>Weiter</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono text-indigo-300 bg-indigo-900 border border-indigo-500/30 rounded">Enter</kbd>
            </motion.button>
         )}
         <motion.button 
           whileHover={{scale: 1.02}} 
           whileTap={{scale: 0.98}} 
           onClick={handleSkip} 
           disabled={gradingProgress}
           className="px-6 py-4.5 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5 rounded-2xl transition-all font-semibold"
         >
           Überspringen
         </motion.button>
       </div>

       <div className="text-center text-xs text-slate-500 dark:text-zinc-500 font-medium">
           <span>Drücke <kbd className="font-mono bg-white/10 border border-white/10 px-1.5 py-0.5 rounded shadow-sm text-slate-200">Enter</kbd> zum Abschicken &amp; Weitergehen</span>
       </div>
      
       <AnimatePresence>
       {result && (
         <motion.div 
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             exit={{ opacity: 0 }}
             className="w-full space-y-4"
         >
            {/* Standard feedback matching */}
            {!aiReport ? (
              <div className={`p-4 w-full text-center rounded-2xl font-semibold text-sm ${result === 'correct' ? 'bg-green-500/10 border border-green-500/20 text-green-400' : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'}`}>
                {result === 'correct' ? 'Richtig gelöst!' : `Leider nicht ganz korrekt. Richtig wäre: ${card.definition}`}
              </div>
            ) : (
              /* High quality AI Feedback breakdown */
              <div className={`p-4 rounded-3xl border text-left space-y-4 ${result === 'correct' ? 'bg-green-500/5 border-green-500/15' : 'bg-rose-500/5 border-rose-500/15'}`}>
                <div className="flex items-center justify-between gap-4">
                  <span className={`text-xs font-bold font-sans uppercase tracking-wider ${result === 'correct' ? 'text-green-400' : 'text-rose-400'}`}>
                    {result === 'correct' ? `KI-Beurteilung: Bestanden (${aiReport.score}%)` : `KI-Beurteilung: Nicht Bestanden (${aiReport.score}%)`}
                  </span>
                  {aiReport.translationTip && (
                    <span className="text-[10px] text-slate-500 bg-black/20 px-2 py-0.5 rounded-full font-mono">
                      Info verfügbar
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-300 dark:text-zinc-400 leading-relaxed font-sans">{aiReport.feedbackText}</p>

                {/* Word breakdown display inside the typing card */}
                <div className="grid grid-cols-1 gap-2">
                  {aiReport.corrections.map((corr, idx) => (
                    <div 
                      key={idx} 
                      className={`px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 ${
                        corr.status === 'correct' 
                          ? 'bg-emerald-500/10 text-emerald-400' 
                          : corr.status === 'warning'
                          ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-rose-500/10 text-rose-400'
                      }`}
                    >
                      <div>
                        <span className="font-mono bg-black/40 px-2.5 py-0.5 rounded text-white mr-1.5">{corr.word}</span>
                        <span className="text-[10px] opacity-70 italic font-sans">{corr.comment}</span>
                      </div>
                      {corr.suggestion && (
                        <span className="font-mono text-[10px] bg-black/20 px-1.5 py-0.5 rounded text-slate-300">
                          {corr.suggestion}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
         </motion.div>
       )}
       </AnimatePresence>
    </motion.div>
  );
}
