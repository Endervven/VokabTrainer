import { useState } from 'react';
import { addVocabularySet, addTerm } from '../../services/firebaseService';
import { motion } from 'motion/react';

export default function CreateSet({ userId, onCreated, onCancel }: { userId: string, onCreated: () => void, onCancel: () => void }) {
  const [title, setTitle] = useState('');
  const [terms, setTerms] = useState([{ term: '', definition: '' }]);

  const save = async () => {
    if (!title) return;
    const set = await addVocabularySet(userId, title, 'Manual Set');
    for (const t of terms) {
        if (t.term && t.definition) await addTerm(set.id, t.term, t.definition);
    }
    onCreated();
  };

  return (
    <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="glass p-8 rounded-3xl w-full max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold mb-6">Neues Set erstellen</h2>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titel des Sets" className="w-full bg-slate-100/50 dark:bg-black/30 p-4 rounded-xl mb-4" />
        {terms.map((t, i) => (
            <div key={i} className="flex gap-2 mb-2">
                <input value={t.term} onChange={(e) => { const nt = [...terms]; nt[i].term = e.target.value; setTerms(nt);}} placeholder="Begriff" className="flex-1 bg-slate-100/50 dark:bg-black/30 p-2 rounded-lg" />
                <input value={t.definition} onChange={(e) => { const nt = [...terms]; nt[i].definition = e.target.value; setTerms(nt);}} placeholder="Definition" className="flex-1 bg-slate-100/50 dark:bg-black/30 p-2 rounded-lg" />
            </div>
        ))}
        <button onClick={() => setTerms([...terms, { term: '', definition: '' }])} className="text-sm text-indigo-400">+ Begriff hinzufügen</button>
        <div className="flex gap-4 mt-8">
            <button onClick={onCancel} className="px-6 py-3 bg-slate-200 dark:bg-white/5 rounded-xl">Abbrechen</button>
            <button onClick={save} className="px-6 py-3 bg-indigo-600 rounded-xl text-white">Set speichern</button>
        </div>
    </motion.div>
  );
}
