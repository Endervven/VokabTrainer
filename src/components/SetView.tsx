import { useState } from 'react';
import FlashcardMode from './FlashcardMode';
import TypingMode from './TypingMode';
import MCQMode from './MCQMode';
import { BookOpen, Brain, Keyboard, List, CheckCircle2, Trash2, Edit2, Maximize, Minimize, Sparkles, AlertCircle } from 'lucide-react';
import { updateTermStatus, deleteTerm, editTerm, renameVocabularySet } from '../services/firebaseService';
import { motion, AnimatePresence } from 'motion/react';
import LearningBackground from './LearningBackground';
import RicoMascot2D from './RicoMascot2D';
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export default function SetView({ set: initialSet, vocab: initialVocab, onBack }: { set: any, vocab: any[], onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'view' | 'flashcard' | 'typing' | 'mcq'>('view');
  const [set, setSet] = useState(initialSet);
  const [vocab, setVocab] = useState(initialVocab);
  const [editingSetTitle, setEditingSetTitle] = useState(false);
  const [newSetTitle, setNewSetTitle] = useState(set.title);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);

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
      await renameVocabularySet(set.id, newSetTitle);
      setSet({...set, title: newSetTitle});
      setEditingSetTitle(false);
  };
  
  const reviewTerm = async (item: any, quality: number) => {
      await updateTermStatus(set.id, item.id, quality);
      setVocab(v => v.map(i => i.id === item.id ? { ...i, srsData: { ...i.srsData, isKnown: quality >= 3, nextReview: new Date(Date.now() + (quality >= 3 ? 86400000 : 0)) } } : i));
  };
  
  const handleDelete = async (itemId: string) => {
      await deleteTerm(set.id, itemId);
      setVocab(v => v.filter(i => i.id !== itemId));
  };

  const enhanceSetWithAI = async () => {
    setIsEnhancing(true);
    try {
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [{ text: `Enhance these vocabulary terms. Make definitions clearer, add synonyms if appropriate. Return JSON. Terms: ${JSON.stringify(vocab.map(v => ({id: v.id, term: v.term, definition: v.definition})))}` }],
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        terms: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    id: { type: Type.STRING },
                                    term: { type: Type.STRING },
                                    definition: { type: Type.STRING }
                                }
                            }
                        }
                    }
                }
            }
        });
        const data = JSON.parse(response.text || "{}");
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
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [{ text: `Explain the Latin word "${item.term}" (definition: "${item.definition}") in a pedagogical way, perhaps adding context or examples.` }]
        });
        alert(response.text);
    } catch (e) {
        console.error("Explanation failed:", e);
    }
  };

  const progress = Math.round((vocab.filter(i => i.srsData?.isKnown).length / vocab.length) * 100) || 0;
  
  const getOrderedVocab = (v: any[]) => {
      const termsWithSRS = v.filter(item => item.srsData?.nextReview);
      if (termsWithSRS.length >= v.length * 0.2 && v.length >= 5) {
          return [...v].sort((a, b) => 
              (new Date(a.srsData?.nextReview || 0).getTime()) - (new Date(b.srsData?.nextReview || 0).getTime())
          );
      }
      return [...v].sort(() => Math.random() - 0.5);
  };

  const displayVocab = getOrderedVocab(vocab);

  return (
    <div className="w-full">
        <div className='flex justify-between items-center mb-6'>
            <button onClick={onBack} className="text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-100">&larr; Back to Dashboard</button>
            <button onClick={toggleFullscreen} className='text-slate-500 dark:text-zinc-400 p-2 bg-slate-100 dark:bg-zinc-800 rounded-xl hover:bg-slate-200 dark:hover:bg-zinc-700'>
                {isFullscreen ? <Minimize size={20}/> : <Maximize size={20}/>}
            </button>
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
                    <button onClick={() => setEditingSetTitle(true)}><Edit2 size={24} className='text-slate-400 hover:text-indigo-600 transition-colors'/></button>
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
        
        <div className="flex flex-wrap gap-4 mb-10 overflow-x-auto pb-2 scrollbar-none">
            {[
                { id: 'view', label: 'Overview', icon: List },
                { id: 'flashcard', label: 'Flashcards', icon: BookOpen },
                { id: 'typing', label: 'Mastery Typing', icon: Keyboard },
                { id: 'mcq', label: 'Rapid Quiz', icon: Brain },
            ].map(tab => (
                <motion.button 
                    whileHover={{scale: 1.03, y: -2}}
                    whileTap={{scale: 0.97}}
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-3 px-8 py-4 rounded-2xl transition-all font-semibold ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300'}`}
                >
                    <tab.icon size={20} />
                    {tab.label}
                </motion.button>
            ))}
             <motion.button 
                whileHover={{scale: 1.03, y: -2}}
                whileTap={{scale: 0.97}}
                onClick={enhanceSetWithAI}
                className={`flex items-center gap-3 px-8 py-4 rounded-2xl transition-all font-semibold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 dark:hover:bg-indigo-900`}
            >
                <Sparkles size={20} />
                AI Enhance Set {isEnhancing && '...'}
            </motion.button>
        </div>

        <motion.div className="relative glass p-10 rounded-3xl border border-slate-100 dark:border-zinc-800" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            {/* Ambient Background Effect */}
            <LearningBackground />
            
            <AnimatePresence mode="wait">
            <motion.div key={activeTab} className="relative z-10" initial={{opacity: 0, y: 20}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: -20}}>
            {activeTab === 'view' && (
                <motion.div key="view" className="grid gap-4" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0, x: -20}}>
                    {displayVocab.map((item, i) => (
                        <motion.div 
                            key={item.id} 
                            layout 
                            initial={{opacity: 0, y: 10}}
                            animate={{opacity: 1, y: 0}}
                            transition={{delay: i * 0.05}}
                            className="p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-100 dark:border-zinc-800 flex justify-between items-center gap-6"
                        >
                            <div>
                                <div className="font-bold text-lg text-slate-900 dark:text-zinc-100 mb-1">{item.term}</div>
                                <div className="text-slate-500 dark:text-zinc-400">{item.definition}</div>
                            </div>
                            <div className='flex gap-3'>
                                <motion.button whileHover={{scale: 1.2}} whileTap={{scale:0.95}} onClick={() => explainTermWithAI(item)} className="p-3 text-slate-400 hover:text-indigo-500 rounded-full hover:bg-indigo-50 dark:hover:bg-indigo-950/30"><AlertCircle size={20}/></motion.button>
                                <motion.button whileHover={{scale: 1.2, color: '#e11d48'}} whileTap={{scale:0.95}} onClick={() => handleDelete(item.id)} className="p-3 text-slate-400 hover:text-rose-500 rounded-full hover:bg-rose-50 rounded-full dark:hover:bg-rose-950/30"><Trash2 size={20}/></motion.button>
                                <motion.button whileHover={{scale: 1.2, color: '#16a34a'}} whileTap={{scale:0.95}} onClick={() => reviewTerm(item, item.srsData?.isKnown ? 0 : 5)} className={`p-3 rounded-full ${item.srsData?.isKnown ? 'text-green-600 bg-green-50 dark:bg-green-950/30' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800'}`} animate={{scale: [1, 1.1, 1]}} transition={{duration: 0.3}}>
                                    <CheckCircle2 size={22} />
                                </motion.button>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>
            )}
            {activeTab === 'flashcard' && <FlashcardMode vocab={displayVocab} onReviewTerm={reviewTerm} />}
            {activeTab === 'typing' && <TypingMode vocab={displayVocab} onReviewTerm={reviewTerm} />}
            {activeTab === 'mcq' && <MCQMode vocab={displayVocab} onReviewTerm={reviewTerm} />}
            </motion.div>
            </AnimatePresence>
        </motion.div>
    </div>
  );
}
