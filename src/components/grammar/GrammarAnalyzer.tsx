import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, ArrowRight, ShieldCheck, RefreshCw, BookOpen, AlertCircle, HelpCircle, CheckCircle2 } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { GrammarCheckResponse } from '../../types';

interface PresetPhrase {
  latin: string;
  german: string;
  category: string;
  notes: string;
}

const PRESET_PHRASES: PresetPhrase[] = [
  {
    latin: 'Amicus fidele protecting est.',
    german: 'Ein treuer Freund ist ein starker Schutz.',
    category: 'Vokabel & Deklination',
    notes: 'Achte auf den Fall und das passende Adjektiv (fidelis).'
  },
  {
    latin: 'Tempus fugit et non recurrit.',
    german: 'Die Zeit flieht und kehrt nicht zurück.',
    category: 'Konjugation',
    notes: 'Beobachte die Verbendungen der 3. Person Singular.'
  },
  {
    latin: 'Alea iacta est.',
    german: 'Der Würfel ist gefallen.',
    category: 'Partizip & Passiv',
    notes: 'Cäsars berühmter Spruch am Fluss Rubikon.'
  },
  {
    latin: 'Multi amici in rebus secundis.',
    german: 'Viele Freunde in guten Zeiten.',
    category: 'Dativ/Ablativ Plural',
    notes: 'Untersuche die o-Deklination Akkusativ vs Ablativ.'
  }
];

export default function GrammarAnalyzer() {
  const [selectedPreset, setSelectedPreset] = useState<PresetPhrase | null>(null);
  const [latinText, setLatinText] = useState('');
  const [userTranslation, setUserTranslation] = useState('');
  const [correctModelTranslation, setCorrectModelTranslation] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GrammarCheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectPreset = (preset: PresetPhrase) => {
    setSelectedPreset(preset);
    setLatinText(preset.latin);
    setCorrectModelTranslation(preset.german);
    setUserTranslation('');
    setResult(null);
    setError(null);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!latinText.trim() || !userTranslation.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const evaluation = await apiClient.checkGrammar(
        latinText,
        userTranslation,
        correctModelTranslation || userTranslation // If no model, evaluate direct translation intent
      );
      setResult(evaluation);
    } catch (err: any) {
      console.error(err);
      setError('Analyse konnte nicht durchgeführt werden. Bitte überprüfe deine Internetverbindung.');
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setSelectedPreset(null);
    setLatinText('');
    setUserTranslation('');
    setCorrectModelTranslation('');
    setResult(null);
    setError(null);
  };

  return (
    <div className="w-full space-y-8" id="grammar-analyzer-canvas">
      {/* Header card with glass effect */}
      <div className="glass p-6 rounded-3xl" id="analyzer-header">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/10">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white font-sans flex items-center gap-2">
                KI Grammatik-Analyst <span className="text-[10px] uppercase tracking-wider bg-indigo-500/20 text-indigo-300 font-mono px-2 py-0.5 rounded-full border border-indigo-500/10">Engine v2</span>
              </h2>
              <p className="text-sm text-slate-400 dark:text-zinc-400 mt-1">
                Lass deine Übersetzungen und grammatikalischen Endungen in Echtzeit durch künstliche Intelligenz zerlegen.
              </p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={resetAll}
            className="self-start md:self-auto px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold text-slate-300 flex items-center gap-2 border border-white/5 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Zurücksetzen
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Setup & Input */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass p-6 rounded-3xl space-y-6">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              <span>Satz auswählen oder eingeben</span>
            </h3>

            {/* Presets Grid */}
            <div className="grid grid-cols-2 gap-3">
              {PRESET_PHRASES.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectPreset(preset)}
                  className={`p-3 text-left rounded-2xl text-xs border transition-all ${
                    selectedPreset?.latin === preset.latin
                      ? 'bg-indigo-600/25 border-indigo-500 font-medium text-white'
                      : 'bg-black/20 border-white/5 hover:border-white/10 text-slate-300 hover:bg-black/35'
                  }`}
                >
                  <p className="font-mono truncate">{preset.latin}</p>
                  <p className="text-[10px] text-indigo-300/80 mt-1">{preset.category}</p>
                </button>
              ))}
            </div>

            <hr className="border-white/5" />

            {/* Custom Input form */}
            <form onSubmit={handleAnalyze} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">Zu übersetzender Begriff / Satz</label>
                <input
                  type="text"
                  value={latinText}
                  onChange={(e) => {
                    setLatinText(e.target.value);
                    if (selectedPreset?.latin !== e.target.value) {
                      setSelectedPreset(null);
                      setCorrectModelTranslation('');
                    }
                  }}
                  placeholder="Z.b. Amica parvam patriam amat"
                  className="w-full px-4 py-3 bg-black/40 border-2 border-indigo-500/10 focus:border-indigo-500 focus:outline-none rounded-2xl text-white placeholder-slate-500 text-sm font-mono transition-colors"
                  required
                />
              </div>

              {selectedPreset && (
                <div className="p-3.5 bg-indigo-500/5 rounded-2xl text-xs text-indigo-300 border border-indigo-500/10">
                  <span className="font-semibold block mb-1">Tipp für diesen Satz:</span>
                  {selectedPreset.notes}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">Deine deutsche Übersetzung</label>
                <textarea
                  value={userTranslation}
                  onChange={(e) => setUserTranslation(e.target.value)}
                  placeholder="Gib hier ein, wie du den Satz übersetzen würdest..."
                  rows={3}
                  className="w-full px-4 py-3 bg-black/40 border-2 border-indigo-500/10 focus:border-indigo-500 focus:outline-none rounded-2xl text-white placeholder-slate-500 text-sm transition-colors resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading || !latinText.trim() || !userTranslation.trim()}
                className="w-full py-4.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:pointer-events-none text-white rounded-2xl text-sm font-bold shadow-lg shadow-indigo-600/15 flex items-center justify-center gap-2.5 transition-all"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    <span>Linguistische Analyse läuft...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-indigo-300" />
                    <span>Übersetzung beurteilen</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right column: Beautiful linguistic reports & score feedback */}
        <div className="lg:col-span-7 flex flex-col justify-stretch">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading-pulse"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center min-h-[400px] glass p-8 rounded-3xl"
              >
                <div className="relative mb-6">
                  <div className="absolute inset-0 bg-indigo-500/25 blur-xl rounded-full w-16 h-16 animate-pulse"></div>
                  <div className="relative p-5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-2xl">
                    <Sparkles className="w-8 h-8 animate-spin text-indigo-300" />
                  </div>
                </div>
                <h4 className="text-lg font-bold text-white mb-2">Die Grammatik-Engine rechnet...</h4>
                <p className="text-slate-400 text-xs max-w-xs text-center leading-relaxed">
                  Die KI überprüft Wortstämme, Deklinationen, Tempuskonstruktionen und mögliche Ausnahmeregeln.
                </p>
              </motion.div>
            ) : error ? (
              <motion.div
                key="error-box"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col items-center justify-center glass p-8 rounded-3xl border border-rose-500/20 text-center"
              >
                <AlertCircle className="w-12 h-12 text-rose-400 mb-3" />
                <h4 className="text-lg font-bold text-white mb-1">Hoppla!</h4>
                <p className="text-sm text-rose-400 max-w-md">{error}</p>
              </motion.div>
            ) : result ? (
              <motion.div
                key="report-card"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 space-y-6"
              >
                {/* Score badge card */}
                <div className="glass p-6 rounded-3xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 transform translate-x-4 -translate-y-4 text-indigo-500/5 select-none font-black text-9xl">
                    {result.score}
                  </div>

                  <div className="flex items-center justify-between gap-6 relative">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-400 font-bold">Ergebnis</span>
                      <h3 className="text-2xl font-bold text-white">
                        {result.isCorrect ? 'Übersetzung Akzeptiert!' : 'Nacharbeit empfohlen'}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {result.assessment === 'perfect' 
                          ? 'Wunderbar! Grammatikalisch und semantisch absolut fehlerfrei.' 
                          : result.assessment === 'improved'
                          ? 'Vom Sinn her richtig, weißt aber Detailfehler bei Beugungen auf.'
                          : 'Diese Übersetzung weicht zu stark von der erwarteten Form ab.'
                        }
                      </p>
                    </div>

                    <div className="text-center">
                      <div className="relative flex items-center justify-center">
                        <svg className="w-20 h-20 transform -rotate-90">
                          <circle cx="40" cy="40" r="34" className="stroke-white/5" strokeWidth="6" fill="transparent" />
                          <circle cx="40" cy="40" r="34" 
                            className={`transition-all duration-1000 ${
                              result.score >= 90 ? 'stroke-emerald-500' : result.score >= 50 ? 'stroke-amber-500' : 'stroke-rose-500'
                            }`} 
                            strokeWidth="6" 
                            fill="transparent" 
                            strokeDasharray={2 * Math.PI * 34}
                            strokeDashoffset={2 * Math.PI * 34 * (1 - result.score / 100)}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute text-xl font-mono font-bold text-white">{result.score}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Elaborated explanation */}
                <div className="glass p-6 rounded-3xl space-y-3">
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">Feedback im Detail</h4>
                  <div className="text-sm text-slate-200 leading-relaxed bg-black/20 p-4 rounded-2xl border border-white/5">
                    {result.feedbackText}
                  </div>
                </div>

                {/* Word breakdown list */}
                <div className="glass p-6 rounded-3xl space-y-4">
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">Wortweise Korrektur</h4>
                  <div className="space-y-3">
                    {result.corrections.map((corr, idx) => (
                      <div 
                        key={idx} 
                        className={`p-3 rounded-2xl text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 border transition-colors ${
                          corr.status === 'correct' 
                            ? 'bg-emerald-500/5 border-emerald-500/15 text-emerald-300' 
                            : corr.status === 'warning'
                            ? 'bg-amber-500/5 border-amber-500/15 text-amber-300'
                            : 'bg-rose-500/5 border-rose-500/15 text-rose-300'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-sm bg-black/40 px-2.5 py-0.5 rounded-lg text-white">
                              {corr.word}
                            </span>
                            <span className="text-[10px] font-semibold tracking-wider font-mono opacity-80 uppercase">
                              {corr.status}
                            </span>
                          </div>
                          <p className="text-slate-300 dark:text-zinc-400 text-xs mt-1.5">{corr.comment}</p>
                        </div>

                        {corr.suggestion && (
                          <div className="self-start md:self-auto bg-black/20 px-3 py-1.5 rounded-xl border border-white/5">
                            <span className="text-[10px] text-slate-500 block">Vorschlag:</span>
                            <span className="font-mono font-bold text-white select-all">{corr.suggestion}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Additional recommendation info */}
                {result.translationTip && (
                  <div className="p-4 bg-indigo-600/10 border border-indigo-500/20 text-xs text-indigo-300 rounded-2xl flex items-start gap-3">
                    <HelpCircle className="w-4.5 h-4.5 shrink-0 text-indigo-400 mt-0.5" />
                    <div>
                      <span className="font-bold block mb-0.5">Grammatischer Lerntipp:</span>
                      {result.translationTip}
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col items-center justify-center min-h-[400px] glass p-8 rounded-3xl text-center border border-white/5 bg-white/5"
              >
                <div className="p-5 bg-white/5 rounded-full text-slate-400 mb-4">
                  <ShieldCheck className="w-10 h-10 text-slate-400" />
                </div>
                <h4 className="text-lg font-bold text-slate-300">Warte auf Eingabe...</h4>
                <p className="text-sm text-slate-500 max-w-xs mt-1">
                  Wähle links einen Beispielsatz oder tippe deinen eigenen ein, um das Gutachten zu starten.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
