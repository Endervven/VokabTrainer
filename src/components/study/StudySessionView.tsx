import { useState } from 'react';
import { Send } from 'lucide-react';
import { audio } from '../../services/audioService';
import { apiClient } from '../../services/apiClient';

export default function StudySessionView({ sessionExercises, onFinish }: { sessionExercises: any[], onFinish: () => void }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [history, setHistory] = useState<any[]>([]);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [userAnswer, setUserAnswer] = useState('');
    
    const currentExercise = sessionExercises[currentIndex];

    const handleSubmit = async () => {
        if (!userAnswer) return;
        setIsAnalyzing(true);
        try {
            const report = await apiClient.checkGrammar(currentExercise.question, userAnswer, currentExercise.answer);
            
            const result = {
                correct: report.isCorrect,
                feedback: `${report.feedbackText}${report.translationTip ? `\n\nLerntipp: ${report.translationTip}` : ''}`
            };
            
            if (result.correct) {
                audio.playSuccess();
            } else {
                audio.playFailure();
            }
            setFeedback(result.feedback);
            setHistory([...history, { exercise: currentExercise, answer: userAnswer, result }]);
        } catch (e) {
            console.error(e);
            audio.playFailure();
            setFeedback("Fehler bei der Überprüfung der Antwort.");
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 max-w-2xl w-full shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">Übung {currentIndex + 1} / {sessionExercises.length}</h2>
                    <button onClick={() => { audio.playClick(); onFinish(); }} className="text-sm text-slate-500 hover:text-slate-700">Sitzung beenden</button>
                </div>
                
                <div className="mb-8">
                    <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">Frage</p>
                    <p className="text-2xl font-bold dark:text-zinc-100">{currentExercise.question}</p>
                </div>
                
                {!feedback ? (
                    <div className="relative">
                         <input 
                            type="text" 
                            className="w-full p-4 pr-12 rounded-2xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 focus:ring-2 focus:ring-indigo-500 outline-none" 
                            placeholder="Antwort hier eingeben..." 
                            value={userAnswer}
                            onChange={(e) => setUserAnswer(e.target.value)}
                        />
                        <button 
                            onClick={handleSubmit}
                            disabled={isAnalyzing}
                            className="absolute right-2 top-2 p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50"
                        >
                            <Send size={20} />
                        </button>
                    </div>
                ) : (
                    <div className="bg-slate-50 dark:bg-zinc-800 p-6 rounded-2xl">
                        <p className="text-lg mb-4">{feedback}</p>
                        <button onClick={() => {
                            audio.playClick();
                            setFeedback(null);
                            setUserAnswer('');
                            if(currentIndex < sessionExercises.length - 1) setCurrentIndex(currentIndex + 1);
                            else onFinish();
                        }} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700">
                            {currentIndex < sessionExercises.length - 1 ? 'Nächste Übung' : 'Sitzung beenden'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
