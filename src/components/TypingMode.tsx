import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';

export default function TypingMode({ vocab, onReviewTerm }: { vocab: { id: string; term: string; definition: string; srsData?: { isKnown: boolean } }[], onReviewTerm?: (item: any, quality: number) => void }) {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<'correct' | 'incorrect' | null>(null);

  if (vocab.length === 0) return <div className="text-center p-8 bg-white/5 rounded-3xl">No terms to show.</div>;

  const card = vocab[index];
  if (!card) return <div className="text-center p-8 bg-white/5 rounded-3xl">Loading...</div>;

  const check = () => {
      const answers = card.definition.split(',').map(s => s.trim().toLowerCase());
      if (answers.includes(input.trim().toLowerCase())) {
          setResult('correct');
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
          if(onReviewTerm) onReviewTerm(card, 5); // 5 for perfect
      } else {
          setResult('incorrect');
          if(onReviewTerm) onReviewTerm(card, 2); // 2 for incorrect
      }
  };

  return (
    <motion.div 
        key={index}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="flex flex-col items-center gap-6 w-full max-w-xl mx-auto glass p-8 rounded-3xl"
    >
      <h3 className="text-3xl font-bold text-white mb-2">{card.term}</h3>
       <motion.input 
         animate={result === 'incorrect' ? { x: [-10, 10, -10, 10, 0] } : {}}
         transition={{ duration: 0.4 }}
         value={input} 
         onChange={(e) => {setInput(e.target.value); setResult(null);}}
         onKeyDown={(e) => e.key === 'Enter' && !result && check()}
         className={`w-full bg-black/40 border-2 rounded-2xl px-6 py-5 text-xl focus:outline-none transition-colors ${!result ? 'border-indigo-500/20 focus:border-indigo-500' : result === 'correct' ? 'border-green-500' : 'border-rose-500'}`}
         placeholder="Type definition..."
         disabled={!!result}
       />
       <div className='flex gap-4'>
         {!result ? (
            <motion.button whileHover={{scale: 1.05}} whileTap={{scale: 0.95}} onClick={check} className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold text-lg transition-all">Check Answer</motion.button>
         ) : (
            <motion.button whileHover={{scale: 1.05}} whileTap={{scale: 0.95}} onClick={() => {setInput(''); setResult(null); setIndex((index + 1) % vocab.length);}} className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold text-lg transition-all">Next Term</motion.button>
         )}
         <motion.button whileHover={{scale: 1.05}} whileTap={{scale: 0.95}} onClick={() => {setInput(''); setResult(null); setIndex((index + 1) % vocab.length);}} className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all">Skip</motion.button>
       </div>
      
      <AnimatePresence>
      {result && (
        <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`p-4 w-full text-center rounded-2xl ${result === 'correct' ? 'bg-green-500/20 text-green-400' : 'bg-rose-500/20 text-rose-400'}`}
        >
            {result === 'correct' ? 'Perfect!' : `Incorrect. Correct: ${card.definition}`}
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
}
