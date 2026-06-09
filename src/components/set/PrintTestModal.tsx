import { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { motion } from 'motion/react';

export default function PrintTestModal({ sets, vocab, onClose }: { sets: any[], vocab: any[], onClose: () => void }) {
  const [selectedSets, setSelectedSets] = useState<string[]>([]);
  const [numWords, setNumWords] = useState(10);
  const [includeMCQ, setIncludeMCQ] = useState(false);

  const handlePrint = () => {
    console.log("handlePrint called");
    // Collect words from selected sets
    const selectedVocabRaw = vocab.filter(t => selectedSets.includes(t.setId));
    const shuffled = [...selectedVocabRaw].sort(() => 0.5 - Math.random());
    const selectedVocab = shuffled.slice(0, numWords);

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        console.error("Popup blocked or failed to open");
        return;
    }

    printWindow.document.write('<html><head><title>Vokabeltest</title>');
    printWindow.document.write(`<style>
        body { font-family: sans-serif; padding: 40px; }
        .row { border-bottom: 2px solid #333; padding: 15px 0; }
        .term { font-weight: bold; margin-bottom: 5px; }
        .space { border-left: 1px dotted #ccc; padding-left: 10px; height: 30px; }
        .mcq-option { margin-top: 5px; }
    </style>`);
    printWindow.document.write('</head><body>');
    printWindow.document.write('<h1>Vokabeltest</h1>');
    selectedVocab.forEach((item: any) => {
        printWindow.document.write(`<div class="row"><div class="term">${item.term}</div>`);
        if (includeMCQ) {
            const distractors = selectedVocab
                .filter(v => v.term !== item.term)
                .sort(() => 0.5 - Math.random())
                .slice(0, 3)
                .map(v => v.definition);
            const options = [...distractors, item.definition].sort(() => 0.5 - Math.random());
            options.forEach(opt => {
                printWindow.document.write(`<div class="mcq-option">□ ${opt}</div>`);
            });
        } else {
            printWindow.document.write('<div class="space"></div>');
        }
        printWindow.document.write('</div>');
    });
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4 pointer-events-auto">
        <motion.div initial={{opacity: 0, scale: 0.9}} animate={{opacity: 1, scale: 1}} className="bg-white dark:bg-zinc-900 p-8 rounded-3xl w-full max-w-lg border dark:border-zinc-800 shadow-2xl">
            <div className='flex justify-between items-center mb-6'>
                <h2 className='text-2xl font-bold'>Test generieren</h2>
                <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full"><X size={20} /></button>
            </div>
            
            <div className='mb-4 space-y-2'>
                <label className='block text-sm font-medium'>Sets auswählen</label>
                <div className='max-h-60 overflow-y-auto pr-2'>
                    {sets.map(s => (
                        <label key={s.id} className='flex items-center gap-2 cursor-pointer p-2 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg'>
                            <input type="checkbox" checked={selectedSets.includes(s.id)} onChange={e => setSelectedSets(e.target.checked ? [...selectedSets, s.id] : selectedSets.filter(id => id !== s.id))} />
                            <span>{s.title}</span>
                        </label>
                    ))}
                </div>
            </div>
            <div className='mb-4'>
                <label className='block text-sm font-medium mb-2'>Anzahl Vokabeln</label>
                <input type="number" value={numWords} onChange={e => setNumWords(parseInt(e.target.value))} className='w-full p-3 bg-slate-100 dark:bg-zinc-800 rounded-xl' />
            </div>
            <div className='mb-6'>
                <label className='flex items-center gap-2 cursor-pointer p-2 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg'>
                  <input type="checkbox" checked={includeMCQ} onChange={e => setIncludeMCQ(e.target.checked)} />
                  Multiple Choice
                </label>
            </div>
            
            <div className="pt-4 border-t dark:border-zinc-800">
              <motion.button 
                whileHover={{scale: 1.02}} 
                whileTap={{scale: 0.98}} 
                onClick={handlePrint} 
                className='w-full p-4 bg-indigo-600 text-white rounded-2xl flex items-center justify-center gap-2 font-bold shadow-lg shadow-indigo-500/30'
              >
                <Printer size={20}/> Drucken
              </motion.button>
            </div>
        </motion.div>
    </div>
  );
}
