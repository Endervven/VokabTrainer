import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { audio } from '../../services/audioService';

export default function MCQMode({ vocab, onReviewTerm }: { vocab: { id: string; term: string; definition: string; srsData?: { isKnown: boolean } }[], onReviewTerm?: (item: any, quality: number) => void }) {
  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  // Freeze the vocabulary list inside a local state for the active study session
  // This guarantees that elements do not shuffle or change indexes mid-quiz
  const [sessionVocab] = useState(() => [...vocab]);

  const card = useMemo(() => sessionVocab[index], [sessionVocab, index]);
  const options = useMemo(() => {
      if (!card) return [];
      const opts = [card.definition];
      while (opts.length < 4) {
          const randTerm = sessionVocab[Math.floor(Math.random() * sessionVocab.length)];
          if (!opts.includes(randTerm.definition)) opts.push(randTerm.definition);
      }
      return opts.sort(() => Math.random() - 0.5);
  }, [card, sessionVocab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key;
      if (['1', '2', '3', '4'].includes(key)) {
        if (!selectedOption) {
          e.preventDefault();
          const idx = parseInt(key, 10) - 1;
          if (options[idx]) {
            handleSelect(options[idx]);
          }
        }
      } else if (key === 'Enter' || key === ' ') {
        if (selectedOption) {
          e.preventDefault();
          nextCard();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedOption, options]);

  if (sessionVocab.length < 4) return <div className="text-center p-8 bg-white/5 rounded-3xl">Need at least 4 terms to practice.</div>;
  if (!card) return <div className="text-center p-8 bg-white/5 rounded-3xl">Loading...</div>;

  const handleSelect = (opt: string) => {
      if (selectedOption) return;
      setSelectedOption(opt);
      const correct = opt === card.definition;
      setIsCorrect(correct);
      if (correct) {
          audio.playSuccess();
          const isHighPerf = localStorage.getItem('high_performance_mode') === 'true';
          if (!isHighPerf) {
              confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
          }
          if(onReviewTerm) onReviewTerm(card, 5); // 5 for perfect
      } else {
          audio.playFailure();
          if(onReviewTerm) onReviewTerm(card, 2); // 2 for incorrect
      }
  };

  const nextCard = () => {
    audio.playClick();
    setSelectedOption(null);
    setIsCorrect(null);
    setIndex((index + 1) % sessionVocab.length);
  };

  return (
    <motion.div 
        key={index}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-6 w-full max-w-xl mx-auto glass p-10 rounded-3xl"
    >
      <h3 className="text-3xl font-bold text-center text-white">{card.term}</h3>
      <div className="flex flex-col gap-3">
        {options.map((opt, idx) => {
            const isSelected = selectedOption === opt;
            const isCorrectOption = opt === card.definition;
            
            return (
                <motion.button 
                    key={opt} 
                    onClick={() => handleSelect(opt)} 
                    disabled={!!selectedOption} 
                    whileHover={{scale: 1.02}}
                    whileTap={{scale: 0.98}}
                    animate={isSelected ? { scale: 1.05 } : {}}
                    className={`p-5 rounded-2xl text-left border-2 transition-all font-medium flex items-center justify-between gap-4 ${
                        selectedOption 
                        ? (isCorrectOption 
                            ? "bg-green-500/20 border-green-500 text-green-300"
                            : (isSelected ? "bg-rose-500/20 border-rose-500 text-rose-300" : "bg-white/5 border-white/5 opacity-50")
                          )
                        : "bg-black/40 hover:bg-white/10 border-indigo-500/20 hover:border-indigo-500 text-slate-100"
                    }`}
                >
                    <span>{opt}</span>
                    <kbd className={`px-2 py-0.5 text-[9px] font-mono rounded border text-slate-300 shadow-sm shrink-0 transition-colors uppercase ${selectedOption ? 'bg-black/40 border-slate-700 opacity-40' : 'bg-white/10 dark:bg-zinc-800 border-white/10'}`}>
                        Taste {idx + 1}
                    </kbd>
                </motion.button>
            );
        })}
      </div>
      
      <div className="text-center text-xs text-slate-400 dark:text-zinc-500 font-medium">
          {selectedOption ? (
              <span>Drücke <kbd className="font-mono bg-white/10 border border-white/10 px-1.5 py-0.5 rounded shadow-sm text-slate-200">Enter</kbd> oder <kbd className="font-mono bg-white/10 border border-white/10 px-1.5 py-0.5 rounded shadow-sm text-slate-200">Leertaste</kbd> für nächste Frage</span>
          ) : (
              <span>Tippe eine Option oder drücke <kbd className="font-mono bg-white/10 border border-white/10 px-1 py-0.5 rounded text-slate-200">1</kbd> - <kbd className="font-mono bg-white/10 border border-white/10 px-1 py-0.5 rounded text-slate-200">4</kbd></span>
          )}
      </div>

      <AnimatePresence>
      {selectedOption && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className='flex justify-center'
          >
            <motion.button 
                whileHover={{scale: 1.05}} whileTap={{scale: 0.95}}
                onClick={nextCard} 
                className="px-10 py-4 bg-indigo-600 rounded-2xl font-bold text-lg text-white hover:bg-indigo-500 transition-all"
            >
                Next Question &rarr;
            </motion.button>
          </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
}
