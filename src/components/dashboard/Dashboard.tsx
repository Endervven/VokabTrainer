import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Flame, Award, Target, Sparkles, Printer, Lock } from 'lucide-react';
import RicoMascot2D from '../ui/RicoMascot2D';

function StarryBackground() {
    const [stars, setStars] = useState<{ id: number; x: number; y: number; size: number; delay: number; duration: number }[]>([]);

    useEffect(() => {
        const list = Array.from({ length: 60 }).map((_, i) => ({
            id: i,
            x: Math.random() * 100,
            y: Math.random() * 100,
            size: Math.random() * 2 + 1,
            delay: Math.random() * -10,
            duration: Math.random() * 4 + 3,
        }));
        setStars(list);
    }, []);

    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none bg-gradient-to-br from-indigo-950/20 via-zinc-950/40 to-purple-950/20 dark:from-indigo-950/40 dark:via-zinc-950 dark:to-purple-950/40 rounded-3xl -z-0">
            <style>{`
                @keyframes twinkle {
                    0%, 100% { opacity: 0.15; }
                    50% { opacity: 1; }
                }
            `}</style>
            {stars.map((s) => (
                <div
                    key={s.id}
                    className="absolute rounded-full bg-white"
                    style={{
                        left: `${s.x}%`,
                        top: `${s.y}%`,
                        width: `${s.size}px`,
                        height: `${s.size}px`,
                        animation: `twinkle ${s.duration}s infinite ease-in-out`,
                        animationDelay: `${s.delay}s`,
                    }}
                />
            ))}
        </div>
    );
}

export default function Dashboard({ savedSets, vocabData, studyPlan, studySession, generateStudyPlan, isGeneratingPlan, generateSmartQuiz, isGeneratingQuiz, gamification, triggerPrint }: { savedSets: any[], vocabData: any[], studyPlan: string, studySession: any[] | null, generateStudyPlan: () => void, isGeneratingPlan: boolean, generateSmartQuiz: () => void, isGeneratingQuiz: boolean, gamification: { streak: number, badges: string[], dailyChallenge: { description: string, completed: boolean } }, triggerPrint: () => void }) {
    const [activeAccessory, setActiveAccessory] = useState(localStorage.getItem('rico_accessory') || '');

    const totalTerms = vocabData.length;
    const knownTerms = vocabData.filter((t: any) => t.srsData?.isKnown).length || 0;
    const mastery = totalTerms ? Math.round((knownTerms / totalTerms) * 100) : 0;
    const xp = (knownTerms * 10) || 0;
    const level = Math.floor(xp / 100) + 1;

    const data = savedSets.map(set => ({
        name: set.title.substring(0, 10),
        mastery: Math.min(100, Math.random() * 100), // Placeholder logic
    }));

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full w-full relative bg-slate-50 dark:bg-zinc-950 p-6 overflow-y-auto min-h-screen">
            <div className="flex justify-end mb-4">
                <motion.button 
                    whileHover={{scale: 1.05}}
                    whileTap={{scale: 0.95}}                
                    onClick={() => { console.log('Print button clicked inside Dashboard'); triggerPrint(); }} 
                    className='flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl shadow-lg hover:bg-indigo-700'
                >
                    <Printer size={18} /> Test drucken
                </motion.button>
            </div>
            
            <div className="flex gap-4 mb-8">
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="glass p-6 rounded-3xl flex items-center gap-4 flex-1">
                    <Flame className="text-orange-500" size={32} />
                    <div>
                        <div className="text-2xl font-bold">{gamification.streak}</div>
                        <div className="text-sm text-slate-500">Tages-Serie</div>
                    </div>
                </motion.div>
                 <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.05 }} className="glass p-6 rounded-3xl flex items-center gap-4 flex-1">
                    <Award className="text-yellow-500" size={32} />
                    <div>
                        <div className="text-2xl font-bold">{gamification.badges.length}</div>
                        <div className="text-sm text-slate-500">Abzeichen</div>
                    </div>
                </motion.div>
                 <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }} className="glass p-6 rounded-3xl flex items-center gap-4 flex-1">
                    <Target className="text-emerald-500" size={32} />
                    <div>
                        <div className="text-sm font-semibold">{gamification.dailyChallenge.description}</div>
                        <div className="text-xs text-slate-500">{gamification.dailyChallenge.completed ? 'Erledigt!' : 'In Arbeit'}</div>
                    </div>
                </motion.div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                <motion.div className="glass p-6 rounded-3xl flex flex-col col-span-1 justify-between" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
                     <div>
                         <div className="flex justify-between items-center mb-3">
                             <h2 className="text-2xl font-black dark:text-zinc-100">Level {level}</h2>
                             <span className="text-xs bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 font-extrabold px-2.5 py-1 rounded-full">{xp} Gesamt-XP</span>
                         </div>
                         <div className='w-full h-3 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden mb-2'>
                            <motion.div className='h-full bg-gradient-to-r from-indigo-500 to-purple-600' initial={{width: 0}} animate={{width: `${(xp % 100) || 0}%`}} transition={{ type: "spring", stiffness: 200, damping: 20 }}/>
                         </div>
                         <p className='text-xs text-slate-500 dark:text-zinc-400 mb-5'>{xp % 100} / 100 XP bis zum nächsten Level</p>
                     </div>

                     <div className="border-t border-slate-100 dark:border-zinc-800/80 pt-4">
                         <h3 className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-3">🎒 Ricos Kleiderschrank</h3>
                         <div className="flex flex-wrap gap-2">
                             {[
                                 { id: '', label: 'Normal', icon: '❌', requiredLevel: 1 },
                                 { id: 'mustache', label: 'Schnauzer', icon: '👨', requiredLevel: 1 },
                                 { id: 'glasses', label: 'Schlau', icon: '👓', requiredLevel: 2 },
                                 { id: 'cape', label: 'Kämpfer', icon: '🦸', requiredLevel: 3 },
                                 { id: 'hat', label: 'Magier', icon: '🧙', requiredLevel: 4 },
                                 { id: 'crown', label: 'König', icon: '👑', requiredLevel: 5 },
                             ].map((item) => {
                                 const isUnlocked = level >= item.requiredLevel;
                                 const isEquipped = activeAccessory === item.id;
                                 return (
                                     <button
                                         key={item.id}
                                         disabled={!isUnlocked}
                                         onClick={() => {
                                             if (isUnlocked) {
                                                 localStorage.setItem('rico_accessory', item.id);
                                                 setActiveAccessory(item.id);
                                                 window.dispatchEvent(new Event('rico_accessory_updated'));
                                             }
                                         }}
                                         title={`${item.label} (Benötigt Level ${item.requiredLevel})`}
                                         className={`w-10 h-10 rounded-full flex items-center justify-center text-lg relative transition-all ${
                                             isEquipped
                                                 ? 'bg-indigo-600 shadow-md shadow-indigo-600/30 scale-110 ring-2 ring-indigo-400 text-white'
                                                 : isUnlocked
                                                 ? 'bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700'
                                                 : 'bg-slate-100 dark:bg-zinc-900 border border-dashed border-slate-200 dark:border-zinc-800 text-slate-300 dark:text-zinc-700 cursor-not-allowed'
                                         }`}
                                     >
                                         {item.icon}
                                         {!isUnlocked && (
                                             <div className="absolute -top-1 -right-1 bg-red-500 text-white p-0.5 rounded-full scale-75">
                                                 <Lock size={10} />
                                             </div>
                                         )}
                                     </button>
                                 );
                             })}
                         </div>
                     </div>
                </motion.div>
                
                <motion.div className="glass p-8 rounded-3xl col-span-2 relative h-64 overflow-hidden" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}>
                    <StarryBackground />
                    <RicoMascot2D className="absolute w-32 h-32 bottom-4 right-4 z-10" />
                    <div className='absolute top-4 left-4'>
                        <h2 className="text-2xl font-bold dark:text-zinc-100">Dein Lernkern</h2>
                        <p className='text-slate-500 dark:text-zinc-400'>Interaktion erkannt</p>
                    </div>
                </motion.div>

                <motion.div className="glass p-8 rounded-3xl col-span-3 flex justify-between items-center" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}>
                    <div>
                        <h2 className="text-2xl font-bold dark:text-zinc-100 mb-2">KI-Lernassistent</h2>
                        <p className="text-slate-500 dark:text-zinc-400">{studyPlan || "Generiere deinen personalisierten Lernplan für heute!"}</p>
                    </div>
                    <div className="flex gap-4">
                        <button onClick={generateStudyPlan} disabled={isGeneratingPlan} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium flex items-center gap-2 hover:bg-indigo-700 disabled:opacity-50">
                             {isGeneratingPlan ? 'Wird generiert...' : 'Plan generieren'}
                        </button>
                        <button onClick={generateSmartQuiz} disabled={isGeneratingQuiz} className="bg-indigo-100 dark:bg-zinc-800 text-indigo-700 dark:text-indigo-300 px-6 py-3 rounded-xl font-medium flex items-center gap-2 hover:bg-indigo-200 dark:hover:bg-zinc-700 disabled:opacity-50">
                             <Sparkles size={20} /> {isGeneratingQuiz ? 'Wird generiert...' : 'Intelligentes Quiz'}
                        </button>
                    </div>
                </motion.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <motion.div className="glass p-8 rounded-3xl" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
                    <h2 className="text-2xl font-bold mb-4 dark:text-zinc-100">Mastery-Übersicht</h2>
                    <div className="text-6xl font-extrabold text-indigo-600 dark:text-indigo-400 mb-2">{mastery}%</div>
                    <p className="text-slate-500 dark:text-zinc-400">Gesamtes Vokabular gemeistert über {savedSets.length} Sets</p>
                </motion.div>

                <motion.div className="glass p-8 rounded-3xl" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
                    <h2 className="text-2xl font-bold mb-4 dark:text-zinc-100">Set-Einblicke</h2>
                    <div className="h-64">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data}>
                                <XAxis dataKey="name" stroke="#94a3b8" />
                                <YAxis stroke="#94a3b8" />
                                <Tooltip contentStyle={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '1rem' }} />
                                <Bar dataKey="mastery" radius={[8, 8, 0, 0]}>
                                    {data.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4f46e5' : '#8b5cf6'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </motion.div>
            </div>
        </motion.div>
    );
}
