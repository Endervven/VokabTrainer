import { useState } from 'react';
import { motion } from 'motion/react';
import RicoMascot2D from './RicoMascot2D';

export default function FlashcardMode({ vocab, onReviewTerm }: { vocab: { id: string; term: string; definition: string; srsData?: { isKnown: boolean } }[], onReviewTerm?: (item: any, quality: number) => void }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (vocab.length === 0) return <div className="text-center p-8 bg-slate-100 dark:bg-zinc-800 rounded-3xl">No flashcards to show.</div>;

  const card = vocab[index];
  if (!card) return <div className="text-center p-8 bg-slate-100 dark:bg-zinc-800 rounded-3xl">Loading...</div>;

  const handleReview = (quality: number) => {
      setFlipped(false);
      setIndex((index + 1) % vocab.length);
      if(onReviewTerm) onReviewTerm(card, quality);
  };

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-lg mx-auto relative min-h-[500px]">
      <div className="absolute inset-0 -z-0 rounded-3xl overflow-hidden flex items-end justify-center pb-20 opacity-20 dark:opacity-10">
        <RicoMascot2D className="w-64 h-64" />
      </div>
      
      <p className="text-sm text-slate-500 dark:text-zinc-500 z-10">Card {index + 1} of {vocab.length}</p>

      <motion.div 
        key={index}
        className="w-full h-80 relative cursor-pointer group z-10 perspective-1000"
        onClick={() => setFlipped(!flipped)}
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
          <div className='flex gap-3 justify-center z-10'>
              {[1, 2, 3, 4, 5].map(q => (
                  <motion.button key={q} whileHover={{scale: 1.1}} whileTap={{scale: 0.9}} onClick={() => handleReview(q)} className={`w-12 h-12 flex items-center justify-center rounded-2xl font-bold transition-colors ${q >=3 ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-zinc-300'}`}>{q}</motion.button>
              ))}
          </div>
      ) : (
          <div className="flex gap-4 z-10">
            <motion.button whileHover={{scale: 1.05}} whileTap={{scale: 0.95}} onClick={() => { setFlipped(false); setIndex((index - 1 + vocab.length) % vocab.length); }} className="px-6 py-3 bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-700 rounded-xl transition-all shadow-sm border border-slate-200 dark:border-zinc-700">Previous</motion.button>
            <motion.button whileHover={{scale: 1.05}} whileTap={{scale: 0.95}} onClick={() => { setIndex((index + 1) % vocab.length); }} className="px-6 py-3 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl transition-all shadow-md">Next</motion.button>
          </div>
      )}
      <p className="text-slate-400 dark:text-zinc-600 text-sm z-10">Click card to flip / Rate quality (1 bad, 5 good)</p>
    </div>
  );
}
