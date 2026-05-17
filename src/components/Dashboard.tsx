import { Canvas } from '@react-three/fiber';
import { Stars, ContactShadows } from '@react-three/drei';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Flame, Award, Target, Sparkles } from 'lucide-react';
import RicoMascot2D from './RicoMascot2D';

export default function Dashboard({ savedSets, vocabData, studyPlan, studySession, generateStudyPlan, isGeneratingPlan, generateSmartQuiz, isGeneratingQuiz, gamification }: { savedSets: any[], vocabData: any[], studyPlan: string, studySession: any[] | null, generateStudyPlan: () => void, isGeneratingPlan: boolean, generateSmartQuiz: () => void, isGeneratingQuiz: boolean, gamification: { streak: number, badges: string[], dailyChallenge: { description: string, completed: boolean } } }) {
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
            
            <div className="flex gap-4 mb-8">
                <div className="glass p-6 rounded-3xl flex items-center gap-4 flex-1">
                    <Flame className="text-orange-500" size={32} />
                    <div>
                        <div className="text-2xl font-bold">{gamification.streak}</div>
                        <div className="text-sm text-slate-500">Tages-Serie</div>
                    </div>
                </div>
                 <div className="glass p-6 rounded-3xl flex items-center gap-4 flex-1">
                    <Award className="text-yellow-500" size={32} />
                    <div>
                        <div className="text-2xl font-bold">{gamification.badges.length}</div>
                        <div className="text-sm text-slate-500">Abzeichen</div>
                    </div>
                </div>
                 <div className="glass p-6 rounded-3xl flex items-center gap-4 flex-1">
                    <Target className="text-emerald-500" size={32} />
                    <div>
                        <div className="text-sm font-semibold">{gamification.dailyChallenge.description}</div>
                        <div className="text-xs text-slate-500">{gamification.dailyChallenge.completed ? 'Erledigt!' : 'In Arbeit'}</div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                <motion.div className="glass p-8 rounded-3xl flex flex-col justify-center items-center col-span-1" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                     <h2 className="text-2xl font-bold mb-4 dark:text-zinc-100">Level {level}</h2>
                     <div className='w-full h-4 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden mb-2'>
                        <motion.div className='h-full bg-indigo-500' initial={{width: 0}} animate={{width: `${(xp % 100) || 0}%`}}/>
                     </div>
                     <p className='text-slate-500 dark:text-zinc-400'>{xp % 100} / 100 XP bis zum nächsten Level</p>
                </motion.div>
                
                <motion.div className="glass p-8 rounded-3xl col-span-2 relative h-64 overflow-hidden" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
                        <Canvas camera={{ position: [0, 0, 5] }}>
                        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
                        <ambientLight intensity={0.5} />
                        <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} />
                        <ContactShadows position={[0, -1.5, 0]} opacity={0.4} scale={10} blur={2} />
                    </Canvas>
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
