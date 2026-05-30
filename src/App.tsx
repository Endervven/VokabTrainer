/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { LogIn, Plus, Trash2, Upload, LayoutDashboard, Database, Camera, Sun, Moon, Search, Printer, Sparkles } from 'lucide-react';
import { addVocabularySet, getVocabularySets, getTerms, signInWithGoogle, parseQuizletText, addTerm, deleteVocabularySet, getPersonalizedStudyPlan } from './services/firebaseService';
import { auth } from './services/firebaseService';
import { onAuthStateChanged, User } from 'firebase/auth';
import SetView from './components/SetView';
import CreateSet from './components/CreateSet';
import PrintTestModal from './components/PrintTestModal';
import Dashboard from './components/Dashboard';
import StudySessionView from './components/StudySessionView';
import { motion } from 'motion/react';
import RicoMascot2D from './components/RicoMascot2D';
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY : "" });

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [savedSets, setSavedSets] = useState<any[]>([]);
  const [activeSet, setActiveSet] = useState<any | null>(null);
  const [activeSetVocab, setActiveSetVocab] = useState<any[]>([]);
  const [allVocab, setAllVocab] = useState<any[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isStudySessionActive, setIsStudySessionActive] = useState(false);
  const [studyPlan, setStudyPlan] = useState('');
  const [studySession, setStudySession] = useState<any[] | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [smartQuiz, setSmartQuiz] = useState<any>(null);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [activeTab, setActiveTab] = useState<'sets' | 'dashboard'>('sets');
  const [importText, setImportText] = useState('');
  const [isLoadingSets, setIsLoadingSets] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [gamification, setGamification] = useState({
      streak: 0,
      lastStudiedDate: '', // YYYY-MM-DD
      badges: [] as string[],
      dailyChallenge: { description: 'Master 5 terms to get a badge!', completed: false }
  });

  const updateStudyActivity = () => {
      const today = new Date().toISOString().split('T')[0];
      if (gamification.lastStudiedDate === today) return; // Already studied today

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      
      let newStreak = gamification.streak;
      if (gamification.lastStudiedDate === yesterdayStr) {
          newStreak += 1;
      } else {
          newStreak = 1;
      }
      
      setGamification(prev => ({
          ...prev,
          streak: newStreak,
          lastStudiedDate: today
      }));
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const generateStudyPlan = async () => {
      if (!user) return;
      setIsGeneratingPlan(true);    
      try {
          const terms = await getPersonalizedStudyPlan(user.uid, savedSets);
          const response = await ai.models.generateContent({
               model: "gemini-3-flash-preview",
               contents: [{ text: `Analysiere diese Begriffe und ihren SRS-Status. 
Erstelle einen Lernplan im folgenden JSON-Format:
{
  "planDescription": "string (motivierende Beschreibung)",
  "exercises": [
    {
      "question": "string",
      "answer": "string",
      "type": "flashcard" | "typing" | "mcq",
      "setId": "string"
    }
  ]
}
Antworte nur als JSON auf Deutsch. Begriffe: ${JSON.stringify(terms.slice(0, 10).map((t: any) => ({term: t.term, definition: t.definition, srs: t.srsData, setId: t.setId})))}` }],
               config: { responseMimeType: "application/json" }
          });
          const plan = JSON.parse(response.text || "{}");
          console.log("Generated Plan:", plan);
          setStudyPlan(plan.planDescription || "Zeit zum Lernen!");
          setStudySession(Array.isArray(plan.exercises) ? plan.exercises : []);
      } catch (e) {
          setStudyPlan("Lernplan konnte nicht generiert werden. Lerne weiter!");
          setStudySession([]);
      } finally {
          setIsGeneratingPlan(false);
      }
  };

  const generateSmartQuiz = async () => {
      if (!user) return;
      setIsGeneratingQuiz(true);    
      try {
          const terms = await getPersonalizedStudyPlan(user.uid, savedSets);
          const weakTerms = terms.filter((t: any) => !t.srsData?.isKnown || t.srsData?.repetitions < 3).slice(0, 5);
          
          const response = await ai.models.generateContent({
               model: "gemini-3-flash-preview",
               contents: [{ text: `Generate a multiple choice quiz for these ${weakTerms.length} terms. Provide questions with 4 options and the correct answer. Format as JSON. Terms: ${JSON.stringify(weakTerms.map((t: any) => ({term: t.term, definition: t.definition})))}` }],
               config: { responseMimeType: "application/json" }
          });
          setSmartQuiz(JSON.parse(response.text || "{}"));
      } catch (e) {
          console.error(e);
      } finally {
          setIsGeneratingQuiz(false);
      }
  };

  useEffect(() => {
    const isDark = localStorage.getItem('theme') === 'dark';
    setTheme(isDark ? 'dark' : 'light');
    if (isDark) document.documentElement.classList.add('dark');
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !user) return;
    
    const set = await addVocabularySet(user.uid, "Importierte Bilder", 'Image');

    for (const file of Array.from(files)) {
        const reader = new FileReader();
        await new Promise<void>((resolve) => {
            reader.onload = async (event) => {
                const base64Image = event.target?.result as string;
                const base64Data = base64Image.split(',')[1];
                
                try {
                    const response = await ai.models.generateContent({
                         model: "gemini-3-flash-preview",
                         contents: [
                             { text: "Extract vocabulary from this Latin vocabulary sheet. Return a JSON object with title and an array of terms, where each term has 'term' and 'definition'. Include all Latin forms." },
                             { inlineData: { mimeType: file.type, data: base64Data } }
                         ],
                         config: {
                             responseMimeType: "application/json",
                             responseSchema: {
                                 type: Type.OBJECT,
                                 properties: {
                                     title: { type: Type.STRING },
                                     terms: { 
                                         type: Type.ARRAY, 
                                         items: {
                                             type: Type.OBJECT,
                                             properties: {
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
                        for (const t of data.terms) await addTerm(set.id, t.term, t.definition);
                    }
                } catch (error) {
                    console.error("Gemini analysis error:", error);
                }
                resolve();
            };
            reader.readAsDataURL(file);
        });
    }
    fetchSets(user.uid);
  };
  useEffect(() => {
    onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
          fetchSets(currentUser.uid);
      }
    });
  }, []);

  const fetchSets = async (userId: string) => {
    setIsLoadingSets(true);
    try {
        const sets = await getVocabularySets(userId);
        setSavedSets(sets);

        const termsArrays = await Promise.all(sets.map(async s => {
            const terms = await getTerms(s.id);
            return terms.map(t => ({ ...t, setId: s.id }));
        }));
        setAllVocab(termsArrays.flat());
    } catch (e) {
        console.error("Failed to fetch sets:", e);
        setSavedSets([]);
    } finally {
        setIsLoadingSets(false);
    }
  };

  useEffect(() => {
    const savedId = localStorage.getItem('activeSetId');
    if (savedId && !activeSet) {
        if (savedId === 'global_marathon') {
            openSet({ id: 'global_marathon', title: 'Alle Vokabeln (Misch-Modus)', isGlobal: true });
        } else if (savedSets.length > 0) {
            const set = savedSets.find(s => s.id === savedId);
            if (set) {
                openSet(set);
            } else {
                localStorage.removeItem('activeSetId');
            }
        }
    }
  }, [savedSets, activeSet, allVocab]);

  const openSet = async (set: any) => {
    localStorage.setItem('activeSetId', set.id);
    setActiveSet(set);
    if (set.id === 'global_marathon') {
      setActiveSetVocab(allVocab);
    } else {
      const terms = await getTerms(set.id);
      setActiveSetVocab(terms);
    }
  };

  const handleImport = async () => {
      if(!user || !importText) return;
      const parsed = parseQuizletText(importText);
      const set = await addVocabularySet(user.uid, 'Imported Set', 'Quizlet');
      for (const t of parsed) await addTerm(set.id, t.term, t.definition);
      fetchSets(user.uid);
      setImportText('');
  };

  const signIn = async () => await signInWithGoogle();

  const filteredSets = savedSets.filter(s => s.title.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredAllVocab = allVocab.filter(v => v.term.toLowerCase().includes(searchQuery.toLowerCase()) || v.definition.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 p-8 font-sans transition-colors duration-300">
      <header className="mb-12 flex justify-between items-center glass p-6 shadow-sm border border-slate-100/50 dark:border-zinc-800/50">
        <h1 className="text-3xl font-bold flex items-center gap-3 text-indigo-700 dark:text-indigo-400">
            <RicoMascot2D className="w-10 h-10" />
            FlexiVocab
        </h1>
        {user && (
                <div className='flex gap-2 bg-slate-100 dark:bg-zinc-800 p-2 rounded-2xl'>
                    <button onClick={() => setActiveTab('sets')} className={`flex items-center gap-2 px-6 py-3 rounded-xl transition-all ${activeTab === 'sets' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'}`}><Database size={18}/>Sets</button>
                    <button onClick={() => setActiveTab('dashboard')} className={`flex items-center gap-2 px-6 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'}`}><LayoutDashboard size={18}/>Dashboard</button>
                </div>
        )}
        <div className='flex items-center gap-4'>
            {studySession && (
                        <motion.button whileHover={{scale: 1.05}} whileTap={{scale: 0.95}} onClick={() => setIsStudySessionActive(true)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-emerald-700">
                            <Sparkles size={16} /> Starten ({studySession.length})
                        </motion.button>
            )}
            <button onClick={toggleTheme} className="p-3 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400">
                {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <button onClick={() => setIsPrinting(true)} className="p-3 rounded-full bg-indigo-100 dark:bg-zinc-800 text-indigo-700 dark:text-indigo-300">
                <Printer size={20} />
            </button>
            {!user ? (
                    <button onClick={signIn} className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-white hover:bg-indigo-700 transition-all shadow-md"><LogIn size={18}/> Anmelden</button>
                ) : (
                    <div className='flex items-center gap-4'>
                        <span className='text-sm text-slate-500 dark:text-zinc-500'>{user.email}</span>
                        <button onClick={() => auth.signOut()} className="text-sm text-indigo-600 dark:text-indigo-400 font-medium">Abmelden</button>
                    </div>
            )}
        </div>
      </header>
      {isStudySessionActive && studySession && (
          <StudySessionView sessionExercises={studySession} onFinish={() => setIsStudySessionActive(false)} aiAgent={ai} />
      )}


      {activeSet ? (
          <SetView set={activeSet} vocab={activeSetVocab} onBack={() => { setActiveSet(null); localStorage.removeItem('activeSetId'); if(user) fetchSets(user.uid); }} />
      ) : activeTab === 'dashboard' ? (
          <Dashboard savedSets={savedSets} vocabData={allVocab} studyPlan={studyPlan} studySession={studySession} generateStudyPlan={generateStudyPlan} isGeneratingPlan={isGeneratingPlan} generateSmartQuiz={generateSmartQuiz} isGeneratingQuiz={isGeneratingQuiz} gamification={gamification} triggerPrint={() => setIsPrinting(true)} />
      ) : isCreating ? (
          <CreateSet userId={user?.uid || ''} onCreated={() => { setIsCreating(false); if(user) fetchSets(user.uid); }} onCancel={() => setIsCreating(false)} />
      ) : (
          <div className="w-full">
            <div className='flex justify-between items-center mb-6'>
                <h2 className="text-2xl font-bold">Deine Sets</h2>
                <div className='flex items-center bg-white dark:bg-zinc-900 rounded-2xl p-2 border dark:border-zinc-800'>
                    <Search className='text-zinc-400' size={20}/>
                    <input type='text' value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder='Sets durchsuchen...' className='bg-transparent p-2 outline-none'/>
                </div>
            </div>
            {isPrinting && <PrintTestModal sets={savedSets} vocab={allVocab} onClose={() => setIsPrinting(false)}/>}
            {isLoadingSets ? (
                <div className="text-center p-8">Loading sets...</div>
            ) : (
                <motion.div 
                    initial="hidden"
                    animate="visible"
                    variants={{
                        hidden: { opacity: 0 },
                        visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
                    }}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
                >
                    <motion.button 
                        variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                        whileHover={{scale: 1.02}} onClick={() => setIsCreating(true)} className="h-48 glass rounded-3xl flex flex-col items-center justify-center gap-4 hover:border-indigo-500 transition-all border dark:border-zinc-800 border-transparent">
                        <Plus size={32} className="text-indigo-400" />
                        <span>Neues Set erstellen</span>
                    </motion.button>
                    <motion.div 
                        variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                        whileHover={{scale: 1.02}} className='glass p-6 rounded-3xl flex flex-col gap-4'>
                        <h3 className='font-semibold flex items-center gap-2'><Upload size={18} /> Importieren</h3>
                        <textarea value={importText} onChange={e => setImportText(e.target.value)} placeholder='Quizlet-Text einfügen...' className='w-full flex-grow bg-slate-100 dark:bg-zinc-800 rounded-xl p-3 border dark:border-zinc-700'/>
                        <button onClick={handleImport} className='w-full p-2 bg-indigo-600 text-white rounded-xl font-medium'>Text importieren</button>
                        
                        <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" multiple className="hidden" />
                        <button onClick={() => fileInputRef.current?.click()} className='w-full p-2 bg-indigo-50 dark:bg-zinc-800 border border-indigo-200 dark:border-zinc-700 text-indigo-700 dark:text-indigo-300 rounded-xl flex items-center justify-center gap-2 font-medium hover:bg-indigo-100 dark:hover:bg-zinc-750'>
                          <Camera size={18} /> Bilder hochladen
                        </button>
                    </motion.div>
                    {allVocab.length > 0 && (
                        <motion.button 
                            variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                            whileHover={{scale: 1.02}}
                            onClick={() => openSet({ id: 'global_marathon', title: 'Alle Vokabeln (Misch-Modus)', isGlobal: true })}
                            className="h-48 text-left bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 dark:from-indigo-950 dark:via-indigo-900 dark:to-purple-900 text-white p-6 rounded-3xl flex flex-col justify-between hover:shadow-xl shadow-indigo-500/20 dark:shadow-indigo-950/20 transition-all cursor-pointer relative overflow-hidden group col-span-1 border border-indigo-400/20"
                        >
                            <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity animate-pulse" />
                            <div className="flex justify-between items-start">
                                <h4 className="font-extrabold text-2xl tracking-tight leading-none">Super-Mischset</h4>
                                <span className="bg-white/10 dark:bg-white/5 backdrop-blur-md text-[10px] uppercase font-black px-2.5 py-1 rounded-full text-indigo-100 border border-white/20">
                                    Misch-Modus
                                </span>
                            </div>
                            <div className='flex justify-between items-end relative z-10'>
                                <div>
                                    <span className="block text-3xl font-black">{allVocab.length}</span>
                                    <span className="text-indigo-100/75 dark:text-indigo-200/50 text-xs font-semibold">Vokabeln aus allen Sets</span>
                                </div>
                                <div className="bg-white text-indigo-600 dark:bg-zinc-900 dark:text-indigo-400 p-2.5 rounded-2xl shadow-md">
                                    <Sparkles size={18} className="animate-pulse" />
                                </div>
                            </div>
                        </motion.button>
                    )}
                    {filteredSets.map(s => (
                        <motion.button 
                            variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                            key={s.id} whileHover={{scale:1.02}} onClick={() => openSet(s)} className="h-48 text-left glass p-6 rounded-3xl flex flex-col justify-between hover:border-indigo-400 border border-transparent dark:border-zinc-800 transition-all">
                            <h4 className="font-semibold text-xl">{s.title}</h4>
                            <div className='flex justify-between items-center'>
                                <span className="text-slate-400 dark:text-zinc-500 text-sm">Vocabulary Set</span>
                                <div onClick={(e) => { e.stopPropagation(); deleteVocabularySet(s.id); fetchSets(user!.uid); }} className='cursor-pointer'><Trash2 size={16} className='text-rose-500/50 hover:text-rose-500'/></div>
                            </div>
                        </motion.button>
                    ))}
                </motion.div>
            )}
          </div>
      )}
    </motion.div>
  );
}


