import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';

export default function MCQMode({ vocab, onReviewTerm }: { vocab: { id: string; term: string; definition: string; srsData?: { isKnown: boolean } }[], onReviewTerm?: (item: any, quality: number) => void }) {
  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const card = useMemo(() => vocab[index], [vocab, index]);
  const options = useMemo(() => {
      if (!card) return [];
      const opts = [card.definition];
      while (opts.length < 4) {
          const randTerm = vocab[Math.floor(Math.random() * vocab.length)];
          if (!opts.includes(randTerm.definition)) opts.push(randTerm.definition);
      }
      return opts.sort(() => Math.random() - 0.5);
  }, [card, vocab]);

  if (vocab.length < 4) return <div className="text-center p-8 bg-white/5 rounded-3xl">Need at least 4 terms to practice.</div>;
  if (!card) return <div className="text-center p-8 bg-white/5 rounded-3xl">Loading...</div>;

  const handleSelect = (opt: string) => {
      if (selectedOption) return;
      setSelectedOption(opt);
      const correct = opt === card.definition;
      setIsCorrect(correct);
      if (correct) {
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
          if(onReviewTerm) onReviewTerm(card, 5); // 5 for perfect
      } else {
          if(onReviewTerm) onReviewTerm(card, 2); // 2 for incorrect
      }
  };

  const nextCard = () => {
    setSelectedOption(null);
    setIsCorrect(null);
    setIndex((index + 1) % vocab.length);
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
        {options.map(opt => {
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
                    className={`p-5 rounded-2xl text-left border-2 transition-all font-medium ${
                        selectedOption 
                        ? (isCorrectOption 
                            ? "bg-green-500/20 border-green-500 text-green-300"
                            : (isSelected ? "bg-rose-500/20 border-rose-500 text-rose-300" : "bg-white/5 border-white/5 opacity-50")
                          )
                        : "bg-black/40 hover:bg-white/10 border-indigo-500/20 hover:border-indigo-500 text-slate-100"
                    }`}
                >
                    {opt}
                </motion.button>
            );
        })}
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
