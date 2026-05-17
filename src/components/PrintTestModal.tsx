import { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { motion } from 'motion/react';

export default function PrintTestModal({ sets, vocab, onClose }: { sets: any[], vocab: any[], onClose: () => void }) {
  const [selectedSets, setSelectedSets] = useState<string[]>([]);
  const [numWords, setNumWords] = useState(10);

  const handlePrint = () => {
    // Collect words from selected sets
    const selectedVocabRaw = vocab.filter(t => selectedSets.includes(t.setId));
    const shuffled = [...selectedVocabRaw].sort(() => 0.5 - Math.random());
    const selectedVocab = shuffled.slice(0, numWords);

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write('<html><head><title>Vokabeltest</title>');
    printWindow.document.write('<style>body { font-family: sans-serif; padding: 40px; } .row { display: flex; border-bottom: 2px solid #333; padding: 15px 0; } .term { flex: 1; font-weight: bold; } .space { flex: 2; border-left: 1px dotted #ccc; padding-left: 10px; }</style>');
    printWindow.document.write('</head><body>');
    printWindow.document.write('<h1>Vokabeltest</h1>');
    selectedVocab.forEach((item: any) => {
        printWindow.document.write(`<div class="row"><div class="term">${item.term}</div><div class="space"></div></div>`);
    });
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div initial={{opacity: 0, scale: 0.9}} animate={{opacity: 1, scale: 1}} className="bg-white dark:bg-zinc-900 p-8 rounded-3xl w-full max-w-lg border dark:border-zinc-800">
            <div className='flex justify-between items-center mb-6'>
                <h2 className='text-2xl font-bold'>Test generieren</h2>
                <button onClick={onClose}><X /></button>
            </div>
            
            <div className='mb-4'>
                <label className='block text-sm font-medium mb-2'>Sets auswählen</label>
                {sets.map(s => (
                    <div key={s.id}>
                        <input type="checkbox" checked={selectedSets.includes(s.id)} onChange={e => setSelectedSets(e.target.checked ? [...selectedSets, s.id] : selectedSets.filter(id => id !== s.id))} />
                        <span className='ml-2'>{s.title}</span>
                    </div>
                ))}
            </div>
            <div className='mb-6'>
                <label className='block text-sm font-medium mb-2'>Anzahl Vokabeln</label>
                <input type="number" value={numWords} onChange={e => setNumWords(parseInt(e.target.value))} className='w-full p-2 bg-slate-100 dark:bg-zinc-800 rounded-xl' />
            </div>
            <button onClick={handlePrint} className='w-full p-3 bg-indigo-600 text-white rounded-xl flex items-center justify-center gap-2'><Printer size={20}/> Drucken</button>
        </motion.div>
    </div>
  );
}
