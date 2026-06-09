import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Timer, Trophy, RotateCcw, AlertTriangle, CheckCircle, Flame } from 'lucide-react';
import { audio } from '../../services/audioService';

interface Term {
  id: string;
  term: string;
  definition: string;
}

export default function MatchMode({ vocab, onWin }: { vocab: Term[]; onWin?: (xp: number) => void }) {
  const [cards, setCards] = useState<{ id: string; text: string; isDefinition: boolean; isMatched: boolean; uniqueId: string }[]>([]);
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [timer, setTimer] = useState(0);
  const [gameActive, setGameActive] = useState(false);
  const [hasWon, setHasWon] = useState(false);
  const [bestTime, setBestTime] = useState<number | null>(null);
  const [errorIds, setErrorIds] = useState<string[]>([]);

  useEffect(() => {
    // Load highscore from localStorage
    const savedBest = localStorage.getItem('match_best_time');
    if (savedBest) {
      setBestTime(parseFloat(savedBest));
    }
    initializeGame();
  }, [vocab]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (gameActive && !hasWon) {
      interval = setInterval(() => {
        setTimer((v) => Math.round((v + 0.1) * 10) / 10);
      }, 100);
    }
    return () => clearInterval(interval);
  }, [gameActive, hasWon]);

  const initializeGame = () => {
    if (vocab.length < 3) return;

    // Pick 5 random terms or up to 6
    const sampleSize = Math.min(6, vocab.length);
    const sorted = [...vocab].sort(() => Math.random() - 0.5);
    const selectedTerms = sorted.slice(0, sampleSize);

    const termCards = selectedTerms.map((t) => ({
      id: t.id,
      text: t.term,
      isDefinition: false,
      isMatched: false,
      uniqueId: `${t.id}-term`,
    }));

    const defCards = selectedTerms.map((t) => ({
      id: t.id,
      text: t.definition,
      isDefinition: true,
      isMatched: false,
      uniqueId: `${t.id}-def`,
    }));

    // Shake together
    const shuffled = [...termCards, ...defCards].sort(() => Math.random() - 0.5);

    setCards(shuffled);
    setSelectedCards([]);
    setErrorIds([]);
    setTimer(0);
    setGameActive(true);
    setHasWon(false);
  };

  const handleCardClick = (uniqueId: string) => {
    if (!gameActive || hasWon) return;
    if (selectedCards.includes(uniqueId)) return;
    
    const card = cards.find((c) => c.uniqueId === uniqueId);
    if (!card || card.isMatched) return;

    audio.playClick();

    // Add to selection
    const newSelections = [...selectedCards, uniqueId];
    setSelectedCards(newSelections);

    if (newSelections.length === 2) {
      const first = cards.find((c) => c.uniqueId === newSelections[0]);
      const second = cards.find((c) => c.uniqueId === newSelections[1]);

      if (first && second) {
        if (first.id === second.id && first.isDefinition !== second.isDefinition) {
          // It's a Match!
          setTimeout(() => {
            setCards((curr) =>
              curr.map((c) =>
                c.id === first.id ? { ...c, isMatched: true } : c
              )
            );
            setSelectedCards([]);
            
            // Check win
            setCards((latestCards) => {
              const updated = latestCards.map((c) =>
                c.id === first.id ? { ...c, isMatched: true } : c
              );
              
              const isMatchComplete = updated.every((c) => c.isMatched);
              if (isMatchComplete) {
                audio.playCompleteGame();
                setHasWon(true);
                setGameActive(false);
                // Save highscore
                const savedBest = localStorage.getItem('match_best_time');
                if (!savedBest || timer < parseFloat(savedBest)) {
                  localStorage.setItem('match_best_time', timer.toString());
                  setBestTime(timer);
                }
                if (onWin) {
                  onWin(50); // Give 50 XP
                }
              } else {
                audio.playSuccess();
              }
              return updated;
            });
          }, 400);
        } else {
          // Failed match
          audio.playFailure();
          setErrorIds(newSelections);
          setTimeout(() => {
            setSelectedCards([]);
            setErrorIds([]);
          }, 800);
        }
      }
    }
  };

  if (vocab.length < 3) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-zinc-900 rounded-3xl border dark:border-zinc-800">
        <AlertTriangle className="text-amber-500 mb-4" size={48} />
        <h3 className="text-xl font-bold mb-2">Zu wenig Vokabeln</h3>
        <p className="text-slate-500 dark:text-zinc-400 max-w-sm mb-6">
          Du musst mindestens 3 Vokabeln im Set haben, um das Match-Spiel zu starten.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
        <div>
          <h3 className="text-2xl font-bold flex items-center gap-2">
            ⚡ Blitz-Match Spiel
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Verbinde jeden Begriff mit seiner richtigen Definition so schnell du kannst!
          </p>
        </div>
        <div className="flex items-center gap-6 bg-slate-100 dark:bg-zinc-800 p-3 rounded-2xl">
          <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold">
            <Timer size={18} />
            <span>{timer.toFixed(1)}s</span>
          </div>
          {bestTime !== null && (
            <div className="flex items-center gap-1.5 text-yellow-600 dark:text-yellow-400 font-bold">
              <Trophy size={18} />
              <span>Rekord: {bestTime.toFixed(1)}s</span>
            </div>
          )}
          <button
            onClick={initializeGame}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-750 transition-colors"
          >
            <RotateCcw size={18} className="text-slate-500" />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!hasWon ? (
          <motion.div
            layout
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4"
          >
            {cards.map((card) => {
              const isSelected = selectedCards.includes(card.uniqueId);
              const isError = errorIds.includes(card.uniqueId);
              
              if (card.isMatched) {
                return (
                  <div
                    key={card.uniqueId}
                    className="h-28 rounded-2xl border-2 border-dashed border-slate-200 dark:border-zinc-800 flex items-center justify-center bg-slate-50 dark:bg-zinc-950/20 text-slate-300 dark:text-zinc-700 font-medium select-none"
                  >
                    Gelöst ✓
                  </div>
                );
              }

              return (
                <motion.div
                  key={card.uniqueId}
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleCardClick(card.uniqueId)}
                  className={`h-28 p-4 rounded-2xl border-2 cursor-pointer flex items-center justify-center text-center font-semibold text-sm transition-all shadow-md select-none ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-indigo-600/20'
                      : isError
                      ? 'bg-rose-100 dark:bg-rose-950/30 border-rose-500 text-rose-700 dark:text-rose-400 animate-shake'
                      : 'bg-white dark:bg-zinc-900 border-slate-100 dark:border-zinc-850 text-slate-800 dark:text-zinc-200 hover:border-indigo-200 dark:hover:border-zinc-700'
                  }`}
                >
                  {card.text}
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center p-12 text-center bg-indigo-50/50 dark:bg-indigo-950/10 rounded-3xl border border-indigo-100 dark:border-indigo-900/30"
          >
            <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/40 rounded-full flex items-center justify-center mb-6 text-indigo-600 dark:text-indigo-400 animate-bounce">
              <CheckCircle size={36} />
            </div>
            <h3 className="text-3xl font-black mb-2 text-slate-900 dark:text-zinc-100">
              Hervorragend gelöst! ⚡
            </h3>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mb-6 max-w-md">
              Du hast alle Paare erfolgreich in <span className="font-bold text-indigo-600 dark:text-indigo-400">{timer.toFixed(1)} Sekunden</span> gematcht!
            </p>
            <div className="flex gap-4">
              <button
                onClick={initializeGame}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg hover:shadow-indigo-500/20"
              >
                <RotateCcw size={18} /> Nochmals spielen
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
