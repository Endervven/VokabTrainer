import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import RicoMascot2D from '../ui/RicoMascot2D';
import { audio } from '../../services/audioService';

export default function FlashcardMode({ vocab, onReviewTerm }: { vocab: { id: string; term: string; definition: string; srsData?: { isKnown: boolean } }[], onReviewTerm?: (item: any, quality: number) => void }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Freeze the vocabulary list inside a local state for the active study session
  // This guarantees that elements do not shuffle or change indexes mid-quiz
  const [sessionVocab] = useState(() => [...vocab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in elements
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

      if (key === 'f' || key === 'F') {
        e.preventDefault();
        handleFlip();
      } else if (key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (['1', '2', '3', '4', '5'].includes(key)) {
        if (flipped) {
          e.preventDefault();
          handleReview(parseInt(key, 10));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [flipped, index, sessionVocab]);

  if (sessionVocab.length === 0) return <div className="text-center p-8 bg-slate-100 dark:bg-zinc-800 rounded-3xl">No flashcards to show.</div>;

  const card = sessionVocab[index];
  if (!card) return <div className="text-center p-8 bg-slate-100 dark:bg-zinc-800 rounded-3xl">Loading...</div>;

  const handleReview = (quality: number) => {
      if (quality >= 3) {
          audio.playSuccess();
      } else {
          audio.playFailure();
      }
      setFlipped(false);
      setIndex((index + 1) % sessionVocab.length);
      if(onReviewTerm) onReviewTerm(card, quality);
  };

  const handleFlip = () => {
      audio.playFlip();
      setFlipped(!flipped);
  };

  const handlePrev = () => {
      audio.playClick();
      setFlipped(false);
      setIndex((index - 1 + sessionVocab.length) % sessionVocab.length);
  };

  const handleNext = () => {
      audio.playClick();
      setIndex((index + 1) % sessionVocab.length);
  };

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-lg mx-auto relative min-h-[500px]">
      <div className="absolute inset-0 -z-0 rounded-3xl overflow-hidden flex items-end justify-center pb-20 opacity-20 dark:opacity-10">
        <RicoMascot2D className="w-64 h-64" />
      </div>
      
      <p className="text-sm text-slate-500 dark:text-zinc-500 z-10">Card {index + 1} of {sessionVocab.length}</p>

      <motion.div 
        key={index}
        className="w-full h-80 relative cursor-pointer group z-10 perspective-1000"
        onClick={handleFlip}
      >
        <motion.div
            className="w-full h-full relative"
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            style={{ transformStyle: 'preserve-3d' }}
        >
            {/* Front */}
            <div className="absolute w-full h-full backface-hidden glass rounded-3xl p-8 flex items-center justify-center border border-slate-200 dark:border-zinc-700 shadow-md">
                <span className="text-4xl font-bold text-slate-900 dark:text-zinc-100 text-center">{card.term}</span>
            </div>
            {/* Back */}
            <div className="absolute w-full h-full backface-hidden glass rounded-3xl p-8 flex items-center justify-center border border-indigo-200 dark:border-indigo-900 rotate-y-180 bg-indigo-50 dark:bg-indigo-950/20 shadow-md" style={{ transform: 'rotateY(180deg)' }}>
                <span className="text-3xl font-semibold text-indigo-700 dark:text-indigo-300 text-center">{card.definition}</span>
            </div>
        </motion.div>
      </motion.div>
      
      {flipped ? (
          <div className='flex flex-col items-center gap-4 z-10 w-full'>
              <span className="text-xs text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">Qualität bewerten (Tasten 1-5)</span>
              <div className='flex gap-3 justify-center'>
                  {[1, 2, 3, 4, 5].map(q => (
                      <motion.button 
                          key={q} 
                          whileHover={{scale: 1.1, y: -2}} 
                          whileTap={{scale: 0.95}} 
                          onClick={() => handleReview(q)} 
                          className={`w-12 h-12 flex flex-col items-center justify-center rounded-2xl font-black transition-all shadow-sm ${
                              q >= 3 
                              ? 'bg-gradient-to-br from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white' 
                              : 'bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-300 dark:hover:bg-zinc-700 border border-slate-300/30 dark:border-zinc-700/50'
                          }`}
                      >
                          <span className="text-lg">{q}</span>
                      </motion.button>
                  ))}
              </div>
          </div>
      ) : (
          <div className="flex gap-4 z-10">
            <motion.button 
                whileHover={{scale: 1.05}} 
                whileTap={{scale: 0.95}} 
                onClick={handlePrev} 
                className="px-6 py-3 bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-700 rounded-xl transition-all shadow-sm border border-slate-200 dark:border-zinc-700 flex items-center gap-2 hover:shadow"
            >
                <span>← Zurück</span>
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-zinc-700 border border-slate-200 dark:border-zinc-600 rounded">←</kbd>
            </motion.button>
            <motion.button 
                whileHover={{scale: 1.05}} 
                whileTap={{scale: 0.95}} 
                onClick={handleNext} 
                className="px-6 py-3 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl transition-all shadow-md flex items-center gap-2 hover:shadow-indigo-500/20"
            >
                <span>Weiter →</span>
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono text-indigo-200 bg-indigo-700 border border-indigo-500/30 rounded">→</kbd>
            </motion.button>
          </div>
      )}
      <div className="flex flex-col items-center gap-2 mt-2 z-10">
          <p className="text-slate-400 dark:text-zinc-500 text-[11px] font-medium flex flex-wrap justify-center items-center gap-x-3 gap-y-1 bg-slate-100/50 dark:bg-zinc-900/40 px-4 py-2 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl">
              <span>Tippe Karte oder <kbd className="font-mono bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 px-1 rounded shadow-sm font-bold text-slate-700 dark:text-zinc-300 text-[10px]">F</kbd> zum Umdrehen</span>
              <span className="text-slate-300 dark:text-zinc-700">•</span>
              <span>Tasten <kbd className="font-mono bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 px-1 rounded shadow-sm font-bold text-slate-700 dark:text-zinc-300 text-[10px]">1</kbd>-<kbd className="font-mono bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 px-1 rounded shadow-sm font-bold text-slate-700 dark:text-zinc-300 text-[10px]">5</kbd> zur Bewertung</span>
              <span className="text-slate-300 dark:text-zinc-700">•</span>
              <span>Pfeiltasten <kbd className="font-mono bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 px-1 rounded shadow-sm font-bold text-slate-700 dark:text-zinc-300 text-[10px]">←</kbd> <kbd className="font-mono bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 px-1 rounded shadow-sm font-bold text-slate-700 dark:text-zinc-300 text-[10px]">→</kbd> zum Blättern</span>
          </p>
      </div>
    </div>
  );
}
