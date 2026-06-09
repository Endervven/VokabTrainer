import { useState, useMemo, useEffect } from 'react';
import FlashcardMode from '../study/FlashcardMode';
import TypingMode from '../study/TypingMode';
import MCQMode from '../study/MCQMode';
import MatchMode from '../study/MatchMode';
import GrammarTables from '../grammar/GrammarTables';
import { BookOpen, Brain, Keyboard, List, CheckCircle2, Trash2, Edit2, Maximize, Minimize, Sparkles, AlertCircle, Zap, Volume2, VolumeX, Star, Save, Plus, Table } from 'lucide-react';
import { updateTermStatus, deleteTerm, editTerm, renameVocabularySet, addTerm, updateGrammarTables } from '../../services/firebaseService';
import { motion, AnimatePresence } from 'motion/react';
import LearningBackground from '../ui/LearningBackground';
import RicoMascot2D from '../ui/RicoMascot2D';
import { apiClient } from '../../services/apiClient';
import { audio } from '../../services/audioService';
import { sortTermsByWeakness } from '../../services/studyService';

export default function SetView({ set: initialSet, vocab: initialVocab, onBack }: { set: any, vocab: any[], onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'view' | 'flashcard' | 'typing' | 'mcq' | 'match' | 'tables'>('view');
  const [set, setSet] = useState(initialSet);
  const [vocab, setVocab] = useState(initialVocab);

  // Synchronize dynamic initial props to local states on update (important for async loading & page reloads)
  useEffect(() => {
    setSet(initialSet);
  }, [initialSet]);

  useEffect(() => {
    setVocab(initialVocab);
  }, [initialVocab]);
  const [editingSetTitle, setEditingSetTitle] = useState(false);
  const [newSetTitle, setNewSetTitle] = useState(set.title);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isMuted, setIsMuted] = useState(audio.getMuted());

  // Advanced features: Star, quick inline add, inline edit, vocabulary filters and details
  const [starredIds, setStarredIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(`starred_sets_${set.id}`) || '[]');
    } catch {
      return [];
    }
  });

  const [vocabFilter, setVocabFilter] = useState<'all' | 'starred' | 'weak'>('all');
  const [addingInline, setAddingInline] = useState(false);
  const [newTermText, setNewTermText] = useState('');
  const [newTermDef, setNewTermDef] = useState('');
  
  const [editingTermId, setEditingTermId] = useState<string | null>(null);
  const [editTermText, setEditTermText] = useState('');
  const [editTermDef, setEditTermDef] = useState('');

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
        setIsFullscreen(true);
    } else {
        document.exitFullscreen();
        setIsFullscreen(false);
    }
  };

  const saveRename = async () => {
      if (set.isGlobal) return;
      await renameVocabularySet(set.id, newSetTitle);
      setSet({...set, title: newSetTitle});
      setEditingSetTitle(false);
  };
  
  const reviewTerm = async (item: any, quality: number) => {
      const targetSetId = set.isGlobal ? (item.setId || set.id) : set.id;
      await updateTermStatus(targetSetId, item.id, quality);
      setVocab(v => v.map(i => i.id === item.id ? { ...i, srsData: { ...i.srsData, isKnown: quality >= 3, nextReview: new Date(Date.now() + (quality >= 3 ? 86400000 : 0)) } } : i));
  };
  
  const handleDelete = async (itemId: string) => {
      const itemToDelete = vocab.find(i => i.id === itemId);
      const targetSetId = set.isGlobal && itemToDelete ? (itemToDelete.setId || set.id) : set.id;
      await deleteTerm(targetSetId, itemId);
      setVocab(v => v.filter(i => i.id !== itemId));
  };

  const toggleStar = (termId: string) => {
      const next = starredIds.includes(termId) ? starredIds.filter(id => id !== termId) : [...starredIds, termId];
      setStarredIds(next);
      localStorage.setItem(`starred_sets_${set.id}`, JSON.stringify(next));
  };

  const speakTerm = (text: string) => {
      if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'la-LA'; // Prefer generic Latin, otherwise defaults
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utterance);
      }
  };

  const handleInlineAdd = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newTermText.trim() || !newTermDef.trim()) return;
      const res = await addTerm(set.id, newTermText.trim(), newTermDef.trim());
      if (res?.id) {
          setVocab(prev => [...prev, {
              id: res.id,
              term: newTermText.trim(),
              definition: newTermDef.trim(),
              srsData: { isKnown: false, repetitions: 0, nextReview: new Date() }
          }]);
      }
      setNewTermText('');
      setNewTermDef('');
      setAddingInline(false);
  };

  const startInlineEdit = (item: any) => {
      setEditingTermId(item.id);
      setEditTermText(item.term);
      setEditTermDef(item.definition);
  };

  const saveInlineEdit = async (itemId: string) => {
      if (!editTermText.trim() || !editTermDef.trim()) return;
      const itemToEdit = vocab.find(i => i.id === itemId);
      const targetSetId = set.isGlobal && itemToEdit ? (itemToEdit.setId || set.id) : set.id;
      await editTerm(targetSetId, itemId, editTermText.trim(), editTermDef.trim());
      setVocab(prev => prev.map(i => i.id === itemId ? { ...i, term: editTermText.trim(), definition: editTermDef.trim() } : i));
      setEditingTermId(null);
  };

  const exportAsCSV = () => {
      const csvContent = "data:text/csv;charset=utf-8," 
          + vocab.map(e => `"${e.term.replace(/"/g, '""')}","${e.definition.replace(/"/g, '""')}"`).join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `${set.title || 'vocabulary'}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const enhanceSetWithAI = async () => {
    setIsEnhancing(true);
    try {
        const formattedTerms = vocab.map(v => ({ id: v.id, term: v.term, definition: v.definition }));
        const data = await apiClient.enhanceSet(formattedTerms);
        if (data.terms) {
            setVocab(v => v.map(item => {
                const updated = data.terms.find((t: any) => t.id === item.id);
                return updated ? { ...item, term: updated.term, definition: updated.definition } : item;
            }));
        }
    } catch (e) {
        console.error("Enhancement failed:", e);
    } finally {
        setIsEnhancing(false);
    }
  };

  const explainTermWithAI = async (item: any) => {
    try {
        const text = await apiClient.explainTerm(item.term, item.definition);
        alert(text);
    } catch (e) {
        console.error("Explanation failed:", e);
    }
  };

  const progress = Math.round((vocab.filter(i => i.srsData?.isKnown).length / vocab.length) * 100) || 0;
  
  const displayVocab = useMemo(() => {
      return sortTermsByWeakness(vocab);
  }, [activeTab, set.id]);

  return (
    <div className="w-full">
        <div className='flex justify-between items-center mb-6'>
            <button onClick={onBack} className="text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-100">&larr; Back to Dashboard</button>
            <div className="flex gap-2">
                <button 
                    onClick={() => {
                        const nextMuted = audio.toggleMute();
                        setIsMuted(nextMuted);
                        if (!nextMuted) {
                            audio.playSuccess();
                        }
                    }} 
                    className="text-slate-500 dark:text-zinc-400 p-2 px-3 bg-slate-100 dark:bg-zinc-800 rounded-xl hover:bg-slate-200 dark:hover:bg-zinc-700 font-semibold flex items-center gap-1.5 text-xs shadow-sm"
                    title={isMuted ? "Sound einschalten" : "Sound stummschalten"}
                >
                    {isMuted ? (
                        <>
                            <VolumeX size={20} className="text-rose-500" />
                            <span>Stumm</span>
                        </>
                    ) : (
                        <>
                            <Volume2 size={20} className="text-emerald-500" />
                            <span>Ton An</span>
                        </>
                    )}
                </button>
                <button onClick={toggleFullscreen} className='text-slate-500 dark:text-zinc-400 p-2 bg-slate-100 dark:bg-zinc-800 rounded-xl hover:bg-slate-200 dark:hover:bg-zinc-700'>
                    {isFullscreen ? <Minimize size={20}/> : <Maximize size={20}/>}
                </button>
            </div>
        </div>
        <div className="flex justify-between items-center mb-8 bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm">
            {editingSetTitle ? (
                <div className='flex gap-2 items-center'>
                    <input value={newSetTitle} onChange={e => setNewSetTitle(e.target.value)} className='text-3xl font-bold bg-slate-100 p-3 rounded-lg border border-indigo-500/50 focus:outline-none dark:bg-zinc-800'/>
                    <button onClick={saveRename} className='px-6 py-3 bg-indigo-600 rounded-xl font-semibold hover:bg-indigo-700 text-white'>Save</button>
                </div>
            ) : (
                <h2 className="text-4xl font-extrabold flex items-center gap-4 text-slate-900 dark:text-zinc-100">
                    <RicoMascot2D className="w-16 h-16"/>
                    {set.title}
                    {!set.isGlobal && (
                        <button onClick={() => setEditingSetTitle(true)}><Edit2 size={24} className='text-slate-400 hover:text-indigo-600 transition-colors'/></button>
                    )}
                </h2>
            )}
            <div className="w-64">
                <div className="flex justify-between text-xs mb-2 text-slate-500 dark:text-zinc-400 font-medium">
                    <span>Mastery Progress</span>
                    <span>{progress}%</span>
                </div>
                <div className="h-3 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div className="h-full bg-indigo-600" initial={{width: 0}} animate={{width: `${progress}%`}} transition={{type: 'spring', stiffness: 50}} />
                </div>
            </div>
        </div>

        {/* Statistics Dashboard Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl shrink-0">
                    <List size={22} />
                </div>
                <div>
                    <div className="text-xl font-extrabold">{vocab.length}</div>
                    <div className="text-[10px] text-slate-400 dark:text-zinc-550 font-black uppercase tracking-wide">Vokabeln</div>
                </div>
            </div>
            
            <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl shrink-0">
                    <CheckCircle2 size={22} />
                </div>
                <div>
                    <div className="text-xl font-extrabold">{vocab.filter(i => i.srsData?.isKnown).length}</div>
                    <div className="text-[10px] text-slate-400 dark:text-zinc-550 font-black uppercase tracking-wide">Gelernt</div>
                </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm flex items-center gap-4 animate-fade-in">
                <div className="p-3 bg-amber-50 dark:bg-amber-955/40 text-amber-600 dark:text-amber-400 rounded-2xl shrink-0">
                    <Zap size={22} className={vocab.filter(item => item.srsData?.nextReview && new Date(item.srsData.nextReview).getTime() <= Date.now()).length > 0 ? "animate-pulse text-amber-500" : ""} />
                </div>
                <div>
                    <div className="text-xl font-extrabold">
                        {vocab.filter(item => item.srsData?.nextReview && new Date(item.srsData.nextReview).getTime() <= Date.now()).length}
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-zinc-550 font-black uppercase tracking-wide">Fällig (SRS)</div>
                </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-yellow-50 dark:bg-yellow-950/40 text-yellow-600 dark:text-yellow-400 rounded-2xl shrink-0">
                    <Star size={22} />
                </div>
                <div>
                    <div className="text-xl font-extrabold">{starredIds.length}</div>
                    <div className="text-[10px] text-slate-400 dark:text-zinc-550 font-black uppercase tracking-wide">Markiert</div>
                </div>
            </div>
        </div>
        
        <div className="flex flex-wrap gap-4 mb-8 overflow-x-auto pb-2 scrollbar-none">
            {[
                { id: 'view', label: 'Allgemein', icon: List },
                { id: 'flashcard', label: 'Karteikarten', icon: BookOpen },
                { id: 'typing', label: 'Tipp-Training', icon: Keyboard },
                { id: 'mcq', label: 'Rapid Quiz', icon: Brain },
                { id: 'match', label: 'Blitz-Match', icon: Zap },
                { id: 'tables', label: 'Grammatik-Tabellen', icon: Table },
            ].map(tab => (
                <motion.button 
                    whileHover={{scale: 1.03, y: -2}}
                    whileTap={{scale: 0.97}}
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-3 px-6 py-3.5 rounded-2xl transition-all font-semibold ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300'}`}
                >
                    <tab.icon size={18} />
                    {tab.label}
                </motion.button>
            ))}
             {!set.isGlobal && (
                 <motion.button 
                    whileHover={{scale: 1.03, y: -2}}
                    whileTap={{scale: 0.97}}
                    onClick={enhanceSetWithAI}
                    className="flex items-center gap-3 px-6 py-3.5 rounded-2xl transition-all font-semibold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 dark:hover:bg-indigo-900 ml-auto"
                >
                    <Sparkles size={18} />
                    Zusatz-KI Boost {isEnhancing && '...'}
                </motion.button>
             )}
             <motion.button
                whileHover={{scale: 1.03, y: -2}}
                whileTap={{scale: 0.97}}
                onClick={exportAsCSV}
                className={`flex items-center gap-3 px-6 py-3.5 rounded-2xl transition-all font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-250 dark:hover:bg-emerald-900 ${set.isGlobal ? 'ml-auto' : ''}`}
            >
                Export CSV
            </motion.button>
        </div>

        <motion.div className="relative glass p-8 rounded-3xl border border-slate-100 dark:border-zinc-800" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            {/* Ambient Background Effect */}
            <LearningBackground />
            
            <AnimatePresence mode="wait">
            <motion.div key={activeTab} className="relative z-10" initial={{opacity: 0, y: 20}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: -20}}>
            {activeTab === 'view' && (
                <motion.div key="view" className="grid gap-4" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0, x: -20}}>
                    
                    {/* Toolbar inside Overview */}
                    <div className="flex flex-wrap justify-between items-center gap-4 bg-slate-55 dark:bg-zinc-900/50 p-4 rounded-2xl border dark:border-zinc-850 mb-4 h-auto">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2">Filter:</span>
                            <button 
                                onClick={() => setVocabFilter('all')}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${vocabFilter === 'all' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200'}`}
                            >
                                Alle ({vocab.length})
                            </button>
                            <button 
                                onClick={() => setVocabFilter('starred')}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${vocabFilter === 'starred' ? 'bg-yellow-500 text-white shadow-sm' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200'}`}
                            >
                                <Star size={12} fill={vocabFilter === 'starred' ? 'white' : 'transparent'} /> Favoriten ({starredIds.length})
                            </button>
                            <button 
                                onClick={() => setVocabFilter('weak')}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${vocabFilter === 'weak' ? 'bg-rose-500 text-white shadow-sm' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200'}`}
                            >
                                Schwach ({vocab.filter(i => !i.srsData?.isKnown).length})
                            </button>
                        </div>

                        {!addingInline && !set.isGlobal ? (
                            <button 
                                onClick={() => setAddingInline(true)}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md"
                            >
                                <Plus size={14} /> Vokabel hinzufügen
                            </button>
                        ) : null}
                    </div>

                    {/* Inline Quick Add Form */}
                    {addingInline && (
                        <motion.form 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            onSubmit={handleInlineAdd}
                            className="p-5 bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-200/50 dark:border-indigo-900/30 rounded-2xl flex flex-wrap gap-4 items-end"
                        >
                            <div className="flex-1 min-w-[200px]">
                                <label className="block text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-1.5">Begriff (z.B. Lateinisches Wort)</label>
                                <input 
                                    type="text" 
                                    value={newTermText} 
                                    onChange={e => setNewTermText(e.target.value)} 
                                    placeholder="z.B. amicus" 
                                    className="w-full bg-white dark:bg-zinc-900 rounded-xl p-2.5 text-sm outline-none border focus:border-indigo-500 dark:border-zinc-800"
                                    required
                                />
                            </div>
                            <div className="flex-1 min-w-[200px]">
                                <label className="block text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-1.5">Definition / Übersetzung</label>
                                <input 
                                    type="text" 
                                    value={newTermDef} 
                                    onChange={e => setNewTermDef(e.target.value)} 
                                    placeholder="z.B. Freund" 
                                    className="w-full bg-white dark:bg-zinc-900 rounded-xl p-2.5 text-sm outline-none border focus:border-indigo-500 dark:border-zinc-800"
                                    required
                                />
                            </div>
                            <div className="flex gap-2">
                                <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">Speichern</button>
                                <button type="button" onClick={() => setAddingInline(false)} className="px-4 py-2.5 bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-semibold">Abbrechen</button>
                            </div>
                        </motion.form>
                    )}

                    {/* Vokabel List Rows */}
                    {vocab.length === 0 ? (
                        <div className="text-center p-12 text-slate-400">Dieses Set enthält noch keine Begriffe. Füge oben welche hinzu!</div>
                    ) : (
                        vocab.filter(item => {
                            if (vocabFilter === 'starred') return starredIds.includes(item.id);
                            if (vocabFilter === 'weak') return !item.srsData?.isKnown;
                            return true;
                        }).map((item, i) => {
                            const isEditing = editingTermId === item.id;
                            const isStarred = starredIds.includes(item.id);
                            const nextReviewRaw = item.srsData?.nextReview;
                            const isDue = nextReviewRaw ? new Date(nextReviewRaw).getTime() <= Date.now() : true;

                            return (
                                <motion.div 
                                    key={item.id} 
                                    layout 
                                    initial={{opacity: 0, y: 10}}
                                    animate={{opacity: 1, y: 0}}
                                    transition={{delay: Math.min(i * 0.04, 0.4)}}
                                    className="p-5 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-100 dark:border-zinc-800/80 flex flex-wrap justify-between items-center gap-4 hover:shadow-md transition-shadow"
                                >
                                    {isEditing ? (
                                        <div className="flex flex-wrap flex-1 gap-3 items-center">
                                            <input 
                                                type="text" 
                                                value={editTermText} 
                                                onChange={e => setEditTermText(e.target.value)} 
                                                className="bg-slate-100 dark:bg-zinc-800 border p-2 text-sm rounded-lg outline-none font-bold"
                                            />
                                            <input 
                                                type="text" 
                                                value={editTermDef} 
                                                onChange={e => setEditTermDef(e.target.value)} 
                                                className="bg-slate-100 dark:bg-zinc-800 border p-2 text-sm rounded-lg flex-1 min-w-[150px] outline-none"
                                            />
                                            <button 
                                                onClick={() => saveInlineEdit(item.id)} 
                                                className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                                            >
                                                <Save size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1.5">
                                                <div className="font-bold text-lg text-slate-900 dark:text-zinc-100">{item.term}</div>
                                                <button 
                                                    onClick={() => speakTerm(item.term)} 
                                                    title="Aussprache anhören" 
                                                    className="p-1 text-slate-400 hover:text-indigo-500 rounded hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                                                >
                                                    <Volume2 size={15} />
                                                </button>
                                                <button 
                                                    onClick={() => toggleStar(item.id)} 
                                                    title={isStarred ? "Aus Favoriten entfernen" : "Zu Favoriten hinzufügen"} 
                                                    className="p-1 rounded transition-colors"
                                                >
                                                    <Star size={15} className={isStarred ? "text-yellow-500 fill-yellow-500" : "text-slate-400 hover:text-yellow-500"} />
                                                </button>
                                            </div>
                                            <div className="text-sm text-slate-500 dark:text-zinc-400 font-medium mb-1">{item.definition}</div>
                                            
                                            {/* SRS Interval / Info badge */}
                                            <div className="flex gap-2">
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${item.srsData?.isKnown ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600' : 'bg-orange-50 dark:bg-orange-950/30 text-orange-600'}`}>
                                                    {item.srsData?.isKnown ? 'Gemeistert' : 'In Arbeit'}
                                                </span>
                                                {item.srsData?.repetitions !== undefined && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-100 dark:bg-zinc-800 text-slate-500">
                                                        Intervall: {item.srsData?.interval || 0}d ({item.srsData?.repetitions || 0} Reps)
                                                    </span>
                                                )}
                                                {isDue && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full font-black bg-rose-50 dark:bg-rose-950/30 text-rose-500">
                                                        Bereit zur Wiederholung
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {!isEditing && (
                                        <div className='flex gap-2 items-center'>
                                            <motion.button whileHover={{scale: 1.1}} whileTap={{scale:0.95}} onClick={() => startInlineEdit(item)} className="p-2 text-slate-400 hover:text-indigo-500 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-950/30"><Edit2 size={16}/></motion.button>
                                            <motion.button whileHover={{scale: 1.1}} whileTap={{scale:0.95}} onClick={() => explainTermWithAI(item)} className="p-2 text-slate-400 hover:text-indigo-500 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800"><AlertCircle size={16}/></motion.button>
                                            <motion.button whileHover={{scale: 1.1}} whileTap={{scale:0.95}} onClick={() => handleDelete(item.id)} className="p-2 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30"><Trash2 size={16}/></motion.button>
                                            <motion.button 
                                                whileHover={{scale: 1.1, color: '#16a34a'}} 
                                                whileTap={{scale:0.95}} 
                                                onClick={() => reviewTerm(item, item.srsData?.isKnown ? 0 : 5)} 
                                                className={`p-2 rounded-xl border ${item.srsData?.isKnown ? 'border-green-200 text-green-600 bg-green-50 dark:bg-green-950/20' : 'border-slate-100 dark:border-zinc-850 text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800'}`}
                                            >
                                                <CheckCircle2 size={18} />
                                            </motion.button>
                                        </div>
                                    )}
                                </motion.div>
                            );
                        })
                    )}
                </motion.div>
            )}
            {activeTab !== 'view' && activeTab !== 'tables' && (
                <div className="mb-6 p-4 bg-indigo-50/80 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl flex items-center gap-3 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    <Sparkles size={16} className="text-indigo-500 shrink-0" />
                    <span>Lern-Fokus: Deine schwächeren und fälligen Vokabeln wurden für diese Session automatisch zuerst eingeplant! 🎯</span>
                </div>
            )}
            {activeTab === 'flashcard' && <FlashcardMode vocab={displayVocab} onReviewTerm={reviewTerm} />}
            {activeTab === 'typing' && <TypingMode vocab={displayVocab} onReviewTerm={reviewTerm} />}
            {activeTab === 'mcq' && <MCQMode vocab={displayVocab} onReviewTerm={reviewTerm} />}
            {activeTab === 'match' && <MatchMode vocab={displayVocab} />}
            {activeTab === 'tables' && (
                <GrammarTables 
                    setId={set.id} 
                    tables={set.grammarTables || []} 
                    onTablesUpdate={async (nextTables) => {
                        await updateGrammarTables(set.id, nextTables);
                        setSet({ ...set, grammarTables: nextTables });
                    }} 
                />
            )}
            </motion.div>
            </AnimatePresence>
        </motion.div>
    </div>
  );
}
