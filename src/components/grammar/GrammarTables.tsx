import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Table, Trash2, Edit2, Plus, Sparkles, Check, X, ArrowLeft, RotateCcw, Eye, HelpCircle, GraduationCap, Grid, Key, Volume2, ArrowUp, ArrowDown } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { audio } from '../../services/audioService';


export interface GrammarTable {
  id: string;
  title: string;
  description?: string;
  cols: string[];
  rows: string[];
  cells: string[][]; // [row][col]
  theme?: 'indigo' | 'emerald' | 'sky' | 'amber' | 'rose' | 'violet';
}

const THEME_MAP = {
  indigo: {
    bg: 'bg-indigo-50/50 dark:bg-indigo-950/20',
    border: 'border-indigo-200/60 dark:border-indigo-900/30 hover:border-indigo-500',
    text: 'text-indigo-700 dark:text-indigo-400',
    headerBg: 'bg-indigo-650 text-white',
    accentText: 'text-indigo-900 dark:text-indigo-200',
    accentBorder: 'border-indigo-500'
  },
  emerald: {
    bg: 'bg-emerald-50/50 dark:bg-emerald-950/20',
    border: 'border-emerald-200/60 dark:border-emerald-900/30 hover:border-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-400',
    headerBg: 'bg-emerald-650 text-white',
    accentText: 'text-emerald-900 dark:text-emerald-200',
    accentBorder: 'border-emerald-500'
  },
  sky: {
    bg: 'bg-sky-50/50 dark:bg-sky-950/20',
    border: 'border-sky-200/60 dark:border-sky-900/30 hover:border-sky-500',
    text: 'text-sky-700 dark:text-sky-400',
    headerBg: 'bg-sky-650 text-white',
    accentText: 'text-sky-900 dark:text-sky-200',
    accentBorder: 'border-sky-500'
  },
  amber: {
    bg: 'bg-amber-50/50 dark:bg-amber-950/20',
    border: 'border-amber-200/60 dark:border-amber-900/30 hover:border-amber-500',
    text: 'text-amber-700 dark:text-amber-400',
    headerBg: 'bg-amber-650 text-white',
    accentText: 'text-amber-900 dark:text-amber-200',
    accentBorder: 'border-amber-500'
  },
  rose: {
    bg: 'bg-rose-50/50 dark:bg-rose-950/20',
    border: 'border-rose-200/60 dark:border-rose-900/30 hover:border-rose-500',
    text: 'text-rose-700 dark:text-rose-400',
    headerBg: 'bg-rose-650 text-white',
    accentText: 'text-rose-900 dark:text-rose-200',
    accentBorder: 'border-rose-500'
  },
  violet: {
    bg: 'bg-violet-50/50 dark:bg-violet-950/20',
    border: 'border-violet-200/60 dark:border-violet-900/30 hover:border-violet-500',
    text: 'text-violet-700 dark:text-violet-400',
    headerBg: 'bg-violet-650 text-white',
    accentText: 'text-violet-900 dark:text-violet-200',
    accentBorder: 'border-violet-500'
  }
};

const SAMPLE_TABLES: GrammarTable[] = [
  {
    id: 'sample_a_declension',
    title: 'a-Deklination (amica)',
    description: 'Deklinations-Endungen für feminine Substantive im Lateinischen (amica = Freundin)',
    cols: ['Singular', 'Plural'],
    rows: ['Nominativ (wer/was)', 'Genitiv (wessen)', 'Dativ (wem)', 'Akkusativ (wen/was)', 'Ablativ (womit/wodurch)'],
    cells: [
      ['amica', 'amicae'],
      ['amicae', 'amicarum'],
      ['amicae', 'amicis'],
      ['amicam', 'amicas'],
      ['amica', 'amicis']
    ],
    theme: 'rose'
  },
  {
    id: 'sample_o_declension',
    title: 'o-Deklination (amicus)',
    description: 'Deklinations-Endungen für maskuline Substantive auf -us im Lateinischen',
    cols: ['Singular', 'Plural'],
    rows: ['Nominativ', 'Genitiv', 'Dativ', 'Akkusativ', 'Ablativ', 'Vokativ'],
    cells: [
      ['amicus', 'amici'],
      ['amici', 'amicorum'],
      ['amico', 'amicis'],
      ['amicum', 'amicos'],
      ['amico', 'amicis'],
      ['amice', 'amici']
    ],
    theme: 'indigo'
  },
  {
    id: 'sample_conjugation_amare',
    title: 'Präsens Aktiv (amare = lieben)',
    description: 'Lateinische Konjugation im Präsens Aktiv der a-Konjugation',
    cols: ['Endung', 'Beispielform'],
    rows: ['1. Person Singular (ich)', '2. Person Singular (du)', '3. Person Singular (er/sie/es)', '1. Person Plural (wir)', '2. Person Plural (ihr)', '3. Person Plural (sie)'],
    cells: [
      ['-o', 'amo'],
      ['-as', 'amas'],
      ['-at', 'amat'],
      ['-amus', 'amamus'],
      ['-atis', 'amatis'],
      ['-ant', 'amant']
    ],
    theme: 'violet'
  }
];

export default function GrammarTables({ setId, tables: initialTables = [], onTablesUpdate, isStandalone = false, onBack }: { setId?: string; tables: any[]; onTablesUpdate: (nextTables: any[], action?: { type: 'save' | 'delete'; table?: any; id?: string }) => Promise<void> | void; isStandalone?: boolean; onBack?: () => void }) {
  const [tables, setTables] = useState<GrammarTable[]>(initialTables);
  const [activeView, setActiveView] = useState<'list' | 'create' | 'study'>('list');
  const [activeTableId, setActiveTableId] = useState<string | null>(null);

  // AI Generation Loading
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiSubject, setAiSubject] = useState('');

  // Create Mode Form fields
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCols, setFormCols] = useState<string[]>(['Singular', 'Plural']);
  const [formRows, setFormRows] = useState<string[]>(['Nominativ', 'Genitiv', 'Dativ', 'Akkusativ', 'Ablativ']);
  const [formCells, setFormCells] = useState<string[][]>([['', ''], ['', ''], ['', ''], ['', ''], ['', '']]);
  const [formTheme, setFormTheme] = useState<'indigo' | 'emerald' | 'sky' | 'amber' | 'rose' | 'violet'>('indigo');
  const [editingTableId, setEditingTableId] = useState<string | null>(null);

  // Study Mode State variables
  const [typedCells, setTypedCells] = useState<string[][]>([]);
  const [isStudyChecked, setIsStudyChecked] = useState(false);
  const [showStudyAnswers, setShowStudyAnswers] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const [showSuccessMascot, setShowSuccessMascot] = useState(false);

  // Sync initial tables from props
  useEffect(() => {
    setTables(initialTables || []);
  }, [initialTables]);

  const activeTable = tables.find(t => t.id === activeTableId);

  // Prepare input grid when studying a table
  useEffect(() => {
    if (activeTable && activeView === 'study') {
      const emptyGrid = activeTable.rows.map(() => activeTable.cols.map(() => ''));
      setTypedCells(emptyGrid);
      setIsStudyChecked(false);
      setShowStudyAnswers(false);
      setWrongCount(0);
      setShowSuccessMascot(false);
    }
  }, [activeTable, activeView]);

  const saveFormTable = async () => {
    if (!formTitle.trim()) return;

    let updatedList = [...tables];
    const itemData: GrammarTable = {
      id: editingTableId || `table_${Date.now()}`,
      title: formTitle.trim(),
      description: formDescription.trim(),
      cols: formCols.filter(c => c.trim()),
      rows: formRows.filter(r => r.trim()),
      cells: formCells,
      theme: formTheme
    };

    if (editingTableId) {
      updatedList = updatedList.map(t => t.id === editingTableId ? itemData : t);
    } else {
      updatedList.push(itemData);
    }

    setTables(updatedList);
    await onTablesUpdate(updatedList, { type: 'save', table: itemData });

    // Reset Form
    setActiveView('list');
    setEditingTableId(null);
    setFormTitle('');
    setFormDescription('');
  };

  const startEditTable = (table: GrammarTable) => {
    setEditingTableId(table.id);
    setFormTitle(table.title);
    setFormDescription(table.description || '');
    setFormCols(table.cols);
    setFormRows(table.rows);
    setFormCells(table.cells);
    setFormTheme(table.theme || 'indigo');
    setActiveView('create');
  };

  const deleteTable = async (tableId: string) => {
    if (!confirm('Möchtest du diese Tabelle wirklich löschen?')) return;
    const next = tables.filter(t => t.id !== tableId);
    setTables(next);
    await onTablesUpdate(next, { type: 'delete', id: tableId });
  };

  const addColumn = () => {
    setFormCols([...formCols, `Spalte ${formCols.length + 1}`]);
    setFormCells(formCells.map(row => [...row, '']));
  };

  const removeColumn = (index: number) => {
    if (formCols.length <= 1) return;
    setFormCols(formCols.filter((_, i) => i !== index));
    setFormCells(formCells.map(row => row.filter((_, i) => i !== index)));
  };

  const addRow = () => {
    setFormRows([...formRows, `Zeile ${formRows.length + 1}`]);
    setFormCells([...formCells, formCols.map(() => '')]);
  };

  const removeRow = (index: number) => {
    if (formRows.length <= 1) return;
    setFormRows(formRows.filter((_, i) => i !== index));
    setFormCells(formCells.filter((_, i) => i !== index));
  };

  const handleCellFormChange = (r: number, c: number, value: string) => {
    const updated = [...formCells];
    updated[r][c] = value;
    setFormCells(updated);
  };

  // Helper template importers
  const importSample = async (sample: GrammarTable) => {
    const freshTable = {
      ...sample,
      id: `table_${Date.now()}_sample`
    };
    const next = [...tables, freshTable];
    setTables(next);
    await onTablesUpdate(next, { type: 'save', table: freshTable });
  };

  // AI generator based on prompt
  const generateAiTable = async () => {
    if (!aiSubject.trim()) return;
    setAiGenerating(true);
    try {
      const data = await apiClient.generateGrammarTable(aiSubject.trim());

      if (data.title && data.cols && data.rows && data.cells) {
        const generatedTable: GrammarTable = {
          id: `table_${Date.now()}_ai`,
          title: data.title,
          description: data.description || `Generierte Tabelle für ${aiSubject}`,
          cols: data.cols,
          rows: data.rows,
          cells: data.cells,
          theme: data.theme || 'indigo'
        };

        const next = [...tables, generatedTable];
        setTables(next);
        await onTablesUpdate(next, { type: 'save', table: generatedTable });
        setAiSubject('');
      } else {
        alert('Die KI hat ein ungültiges Tabellen-Format geliefert. Bitte versuche es noch einmal.');
      }
    } catch (e) {
      console.error("AI Table generation failed:", e);
      alert('Tabelle konnte nicht generiert werden: ' + (e instanceof Error ? e.message : 'Unbekannter Fehler'));
    } finally {
      setAiGenerating(false);
    }
  };

  // Study Logic: Check Cell Equality
  const isCellMatch = (typed: string, actual: string) => {
    const typedNorm = typed.trim().toLowerCase();
    const actualNorm = actual.trim().toLowerCase();
    
    // Support slashed options e.g. "-us / -er"
    const slashParts = actualNorm.split('/').map(p => p.trim());
    const commaParts = actualNorm.split(',').map(p => p.trim());
    const combinedParts = [...slashParts, ...commaParts];
    
    return combinedParts.includes(typedNorm) || typedNorm === actualNorm;
  };

  const checkStudySession = () => {
    if (!activeTable) return;
    setIsStudyChecked(true);
    let wrong = 0;
    activeTable.rows.forEach((_, r) => {
      activeTable.cols.forEach((_, c) => {
        const typed = typedCells[r][c];
        const correct = activeTable.cells[r][c];
        if (!isCellMatch(typed, correct)) {
          wrong++;
        }
      });
    });

    setWrongCount(wrong);

    if (wrong === 0) {
      audio.playSuccess();
      setShowSuccessMascot(true);
    } else {
      audio.playClick();
    }
  };

  const revealAllStudyAnswers = () => {
    setShowStudyAnswers(p => !p);
  };

  const resetStudySession = () => {
    if (!activeTable) return;
    const emptyGrid = activeTable.rows.map(() => activeTable.cols.map(() => ''));
    setTypedCells(emptyGrid);
    setIsStudyChecked(false);
    setShowStudyAnswers(false);
    setWrongCount(0);
    setShowSuccessMascot(false);
  };

  const handleStudyCellChange = (r: number, c: number, value: string) => {
    const updated = [...typedCells];
    updated[r][c] = value;
    setTypedCells(updated);
  };

  // Arrow navigation inside the active study cell grid
  const handleStudyCellKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    let nextRow = r;
    let nextCol = c;
    
    if (e.key === 'ArrowUp') {
      nextRow = r - 1;
    } else if (e.key === 'ArrowDown') {
      nextRow = r + 1;
    } else if (e.key === 'ArrowLeft') {
      if (e.currentTarget.selectionStart === 0) {
        nextCol = c - 1;
      }
    } else if (e.key === 'ArrowRight') {
      if (e.currentTarget.selectionEnd === e.currentTarget.value.length) {
        nextCol = c + 1;
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // Move to next cell, wrapping around
      if (c === activeTable!.cols.length - 1) {
        nextRow = r + 1;
        nextCol = 0;
      } else {
        nextCol = c + 1;
      }
    } else {
      return;
    }

    const nextInput = document.getElementById(`study-cell-${nextRow}-${nextCol}`);
    if (nextInput) {
      e.preventDefault();
      (nextInput as HTMLInputElement).focus();
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'la-LA';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="w-full text-slate-900 dark:text-zinc-100 min-h-[400px]">
      <AnimatePresence mode="wait">
        {activeView === 'list' && (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="flex flex-col gap-8"
          >
            {/* Header Toolbar */}
            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 bg-slate-100/50 dark:bg-zinc-900/60 p-5 rounded-3xl border border-slate-200/50 dark:border-zinc-800/60 shadow-sm">
              <div>
                <h3 className="text-xl font-black text-slate-800 dark:text-zinc-200 flex items-center gap-2">
                  <Table size={22} className="text-indigo-500 animate-pulse" />
                  Grammatik- &amp; Endungstabellen
                </h3>
                <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1 font-medium">
                  Erstelle personalisierte Deklinations- und Konjugations-Raster zum systematischen Endungen-Lernen.
                </p>
              </div>

              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => {
                    setEditingTableId(null);
                    setFormTitle('');
                    setFormDescription('');
                    setFormCols(['Singular', 'Plural']);
                    setFormRows(['Nominativ', 'Genitiv', 'Dativ', 'Akkusativ', 'Ablativ']);
                    setFormCells([['', ''], ['', ''], ['', ''], ['', ''], ['', '']]);
                    setFormTheme('indigo');
                    setActiveView('create');
                  }}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl text-xs flex items-center gap-1.5 shadow-md active:scale-98 transition-all"
                >
                  <Plus size={14} /> Manuell erstellen
                </button>
              </div>
            </div>

            {/* AI Generator Box */}
            <div className="p-6 bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/20 dark:to-violet-950/20 border border-indigo-200/50 dark:border-indigo-900/30 rounded-3xl shadow-sm flex flex-col md:flex-row items-center gap-6">
              <div className="p-4 bg-indigo-100 dark:bg-indigo-950/60 rounded-2xl text-indigo-600 dark:text-indigo-400 shrink-0">
                <Sparkles size={26} className="animate-pulse" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-base text-slate-900 dark:text-indigo-200">Mit Gemini KI Tabellen im Nu generieren</h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 font-medium leading-relaxed">
                  Trage z.B. „Lateinische u-Deklination (manus)“ oder „Italienische Verben auf -are Präsens“ ein. Die AI erstellt das komplette Deklinations-/Konjugationsschema als interaktive Lerntabelle.
                </p>
                <div className="flex gap-2 mt-4 max-w-xl">
                  <input
                    type="text"
                    value={aiSubject}
                    onChange={e => setAiSubject(e.target.value)}
                    placeholder="z.B. Lateinische a-Deklination oder Französisch Verben"
                    className="flex-1 bg-white dark:bg-zinc-900 border dark:border-zinc-800 rounded-xl px-4 py-2 text-xs outline-none focus:border-indigo-500"
                    onKeyDown={e => e.key === 'Enter' && generateAiTable()}
                    disabled={aiGenerating}
                  />
                  <button
                    onClick={generateAiTable}
                    disabled={aiGenerating || !aiSubject.trim()}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {aiGenerating ? 'Generiere...' : 'KI Generieren'}
                  </button>
                </div>
              </div>
            </div>

            {/* List of Tables */}
            {tables.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-6 border-2 border-dashed border-slate-200 dark:border-zinc-800 rounded-3xl bg-white/50 dark:bg-zinc-900/10">
                <Grid size={44} className="text-slate-300 dark:text-zinc-700 mb-3" />
                <h4 className="font-bold text-slate-700 dark:text-zinc-300">Keine Tabellen angelegt</h4>
                <p className="text-xs text-slate-400 dark:text-zinc-500 text-center max-w-sm mt-1 mb-6">
                  Du hast {isStandalone ? 'noch keine eigenen' : 'für dieses Set noch keine'} Grammatik-Tabellen erstellt. Erstelle eine manuell, benutze die KI-Option oder importiere eine Vorlage unten!
                </p>

                {/* Quick import suggestions */}
                <div className="w-full max-w-2xl mt-4">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-400 text-center mb-3">Schnell-Vorlagen importieren</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {SAMPLE_TABLES.map(sample => (
                      <button
                        key={sample.id}
                        onClick={() => importSample(sample)}
                        className="text-left p-4 bg-white dark:bg-zinc-900 border dark:border-zinc-800/80 rounded-2xl hover:border-indigo-400 dark:hover:border-indigo-700 shadow-sm hover:shadow transition-all group flex flex-col justify-between h-28"
                      >
                        <div>
                          <div className="text-xs font-bold line-clamp-1 group-hover:text-indigo-600">{sample.title}</div>
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500 line-clamp-2 mt-1 leading-snug">{sample.description}</div>
                        </div>
                        <div className="text-[9px] font-bold text-indigo-500 mt-2 flex items-center gap-1">
                          Vorlagen-Import &rarr;
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tables.map(table => {
                  const theme = THEME_MAP[table.theme || 'indigo'];
                  const totalCells = table.rows.length * table.cols.length;
                  return (
                    <motion.div
                      key={table.id}
                      whileHover={{ scale: 1.01, y: -2 }}
                      className={`p-6 rounded-3xl border flex flex-col justify-between ${theme.bg} ${theme.border} transition-all shadow-sm`}
                    >
                      <div>
                        <div className="flex justify-between items-start gap-4">
                          <h4 className={`text-lg font-black ${theme.accentText}`}>{table.title}</h4>
                          <span className={`text-[10px] uppercase font-black tracking-wider px-2 py-0.5 rounded-full ${table.id.includes('sample') ? 'bg-slate-200 text-slate-600' : 'bg-indigo-100 text-indigo-85 text-indigo-700'}`}>
                            {table.cols.length}x{table.rows.length} Raster
                          </span>
                        </div>
                        {table.description && (
                          <p className="text-xs text-slate-400 dark:text-zinc-400 mt-1 lines-clamp-2 font-medium leading-relaxed">
                            {table.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap justify-between items-center gap-2 mt-6 pt-4 border-t border-slate-200/50 dark:border-zinc-800/30">
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => {
                              setActiveTableId(table.id);
                              setActiveView('study');
                            }}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black shadow flex items-center gap-1 shrink-0 transition-transform active:scale-98"
                          >
                            <GraduationCap size={14} /> Üben / Abfragen
                          </button>
                          <button
                            onClick={() => startEditTable(table)}
                            className="p-2 text-slate-400 hover:text-indigo-600 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 shadow-sm border border-slate-200/40 dark:border-zinc-800/30"
                            title="Tabelle bearbeiten"
                          >
                            <Edit2 size={13} />
                          </button>
                        </div>
                        <button
                          onClick={() => deleteTable(table.id)}
                          className="p-2 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/20 shadow-sm"
                          title="Tabelle löschen"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* Create or Edit Table Form */}
        {activeView === 'create' && (
          <motion.div
            key="create"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="glass p-6 md:p-8 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm"
          >
            <div className="flex items-center gap-3 mb-6">
              <button
                onClick={() => setActiveView('list')}
                className="p-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-500 hover:text-slate-700 dark:text-zinc-400 rounded-xl transition-all"
              >
                <ArrowLeft size={16} />
              </button>
              <h3 className="text-xl font-bold">
                {editingTableId ? 'Grammatik-Tabelle editieren' : 'Neue Grammatik-Tabelle erstellen'}
              </h3>
            </div>

            <div className="space-y-4 mb-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1.5">Tabellen-Titel</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    placeholder="z.B. a-Deklination (amica)"
                    className="w-full bg-slate-50 dark:bg-zinc-900 rounded-xl p-3 text-sm border dark:border-zinc-800 focus:border-indigo-500 outline-none font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1.5">Farbschema (Theme)</label>
                  <div className="flex gap-2">
                    {(Object.keys(THEME_MAP) as Array<keyof typeof THEME_MAP>).map(themeName => (
                      <button
                        key={themeName}
                        type="button"
                        onClick={() => setFormTheme(themeName)}
                        className={`w-8 h-8 rounded-full border-2 transition-transform ${
                          formTheme === themeName ? 'scale-110 border-indigo-500' : 'border-transparent'
                        } ${
                          themeName === 'indigo' ? 'bg-indigo-500' :
                          themeName === 'emerald' ? 'bg-emerald-500' :
                          themeName === 'sky' ? 'bg-sky-500' :
                          themeName === 'amber' ? 'bg-amber-500' :
                          themeName === 'rose' ? 'bg-rose-500' :
                          'bg-violet-500'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1.5">Erklärung / Notiz (optional)</label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="z.B. Endungen für feminine Substantive im Lateinischen"
                  className="w-full bg-slate-50 dark:bg-zinc-900 rounded-xl p-3 text-sm border dark:border-zinc-800 focus:border-indigo-500 outline-none"
                />
              </div>
            </div>

            {/* Layout Customizer of Rows and Cols */}
            <div className="bg-slate-50 dark:bg-zinc-900/60 p-5 rounded-2xl border dark:border-zinc-800 mb-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Raster anpassen</span>
                <div className="flex gap-2">
                  <button
                    onClick={addColumn}
                    className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-lg border border-indigo-100 hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                  >
                    + Spalte hinzufügen
                  </button>
                  <button
                    onClick={addRow}
                    className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-lg border border-indigo-100 hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                  >
                    + Zeile hinzufügen
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto pb-4">
                <table className="w-full min-w-[700px] border-collapse">
                  <thead>
                    <tr>
                      <th className="w-1/4 p-2 text-xs font-bold text-left text-slate-400 uppercase tracking-wider">Zeilen-Beschriftung</th>
                      {formCols.map((col, cIdx) => (
                        <th key={cIdx} className="p-2 text-xs">
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={col}
                              onChange={e => {
                                const next = [...formCols];
                                next[cIdx] = e.target.value;
                                setFormCols(next);
                              }}
                              className="bg-white dark:bg-zinc-950 rounded p-1 text-center font-bold text-xs border border-transparent hover:border-slate-300 w-full"
                              placeholder="Spaltenheader"
                            />
                            {formCols.length > 1 && (
                              <button
                                onClick={() => removeColumn(cIdx)}
                                className="text-rose-450 hover:text-rose-600 text-xs font-bold px-1"
                                title="Spalte löschen"
                              >
                                &times;
                              </button>
                            )}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {formRows.map((rowName, rIdx) => (
                      <tr key={rIdx} className="border-t border-slate-200/50 dark:border-zinc-800/40">
                        <td className="p-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={rowName}
                              onChange={e => {
                                const next = [...formRows];
                                next[rIdx] = e.target.value;
                                setFormRows(next);
                              }}
                              className="bg-white dark:bg-zinc-950 rounded p-1 font-bold text-xs border border-transparent hover:border-slate-300 w-full"
                              placeholder="Zeilenheader"
                            />
                            {formRows.length > 1 && (
                              <button
                                onClick={() => removeRow(rIdx)}
                                className="text-rose-450 hover:text-rose-600 font-bold px-1"
                                title="Zeile löschen"
                              >
                                &times;
                              </button>
                            )}
                          </div>
                        </td>
                        {formCols.map((_, cIdx) => (
                          <td key={cIdx} className="p-2">
                            <input
                              type="text"
                              value={formCells[rIdx]?.[cIdx] || ''}
                              onChange={e => handleCellFormChange(rIdx, cIdx, e.target.value)}
                              placeholder="..."
                              className="bg-white dark:bg-zinc-950 border dark:border-zinc-800 rounded p-1.5 shadow-inner text-sm text-center font-semibold w-full focus:border-indigo-500 outline-none"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setActiveView('list')}
                className="px-6 py-3 bg-slate-200 dark:bg-zinc-850 hover:bg-slate-300 text-slate-700 dark:text-zinc-300 rounded-2xl text-sm font-semibold transition-colors"
              >
                Abbrechen
              </button>
              <button
                onClick={saveFormTable}
                disabled={!formTitle.trim()}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl text-sm shadow-md disabled:opacity-50 transition-colors"
              >
                Speichern &amp; Sichern
              </button>
            </div>
          </motion.div>
        )}

        {/* STUDY / TRAINER MODE IN A GRID */}
        {activeView === 'study' && activeTable && (
          <motion.div
            key="study"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="flex flex-col gap-6"
          >
            {/* Header toolbar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-100/50 dark:bg-zinc-900/60 p-5 rounded-3xl border border-slate-200/50 dark:border-zinc-800/60 shadow-sm">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveView('list')}
                  className="p-2 bg-slate-200 dark:bg-zinc-800 hover:bg-slate-300 text-slate-500 hover:text-slate-700 dark:text-zinc-300 rounded-xl transition-all"
                  title="Zurück zum Raster"
                >
                  <ArrowLeft size={16} />
                </button>
                <div>
                  <h4 className="text-lg font-black text-slate-800 dark:text-zinc-100 flex items-center gap-2">
                    Lernen: {activeTable.title}
                  </h4>
                  {activeTable.description && (
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                      {activeTable.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={resetStudySession}
                  className="px-4 py-2 bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-xl text-xs font-bold hover:bg-slate-300 dark:hover:bg-zinc-700 flex items-center gap-1.5"
                >
                  <RotateCcw size={13} />
                  Zurücksetzen
                </button>
                <button
                  onClick={revealAllStudyAnswers}
                  className="px-4 py-2 bg-slate-200 dark:bg-zinc-800 text-slate-650 dark:text-zinc-300 rounded-xl text-xs font-bold hover:bg-slate-300 dark:hover:bg-zinc-700 flex items-center gap-1.5"
                >
                  <Eye size={13} />
                  {showStudyAnswers ? 'Lösungen ausblenden' : 'Hilfe (Lösungen zeigen)'}
                </button>
              </div>
            </div>

            {/* Mascot interaction */}
            {showSuccessMascot && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-emerald-50 dark:bg-emerald-950/20 border-2 border-emerald-500 rounded-3xl p-5 flex items-center gap-4 text-emerald-800 dark:text-emerald-200"
              >
                <div className="text-4xl">🎉</div>
                <div>
                  <h5 className="font-extrabold text-base">Hervorragende Leistung!</h5>
                  <p className="text-xs mt-0.5 leading-relaxed font-semibold">
                    Du hast alle Endungen in der Tabelle perfekt ausgefüllt! Dein Gehirn festigt diese grammatikalischen Muster jetzt hervorragend. Mach weiter so!
                  </p>
                </div>
              </motion.div>
            )}

            {/* Grid Training UI */}
            <div className="bg-white dark:bg-zinc-900 border dark:border-zinc-850 p-6 md:p-8 rounded-3xl shadow-sm overflow-x-auto relative">
              <table className="w-full min-w-[650px] border-collapse">
                <thead>
                  <tr>
                    <th className="p-3 w-1/4 text-xs font-black uppercase tracking-wider text-slate-400 text-left border-b border-slate-200 dark:border-zinc-800">
                      Raster (Endungen)
                    </th>
                    {activeTable.cols.map((col, colIdx) => (
                      <th
                        key={colIdx}
                        className="p-3 text-sm font-extrabold text-slate-800 dark:text-zinc-200 text-center border-b border-slate-200 dark:border-zinc-800"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeTable.rows.map((rowName, rIdx) => (
                    <tr
                      key={rIdx}
                      className="border-b border-slate-100 dark:border-zinc-850/40 hover:bg-slate-50/50 dark:hover:bg-zinc-950/20 last:border-0"
                    >
                      <td className="p-3 py-4 font-extrabold text-xs text-slate-550 dark:text-zinc-400">
                        {rowName}
                        <button
                          onClick={() => speakText(rowName)}
                          className="ml-2 p-1 bg-slate-100 hover:bg-indigo-100 text-slate-400 hover:text-indigo-600 rounded transition"
                          title="Aussprache anhören"
                        >
                          <Volume2 size={12} />
                        </button>
                      </td>
                      {activeTable.cols.map((_, cIdx) => {
                        const typed = typedCells[rIdx]?.[cIdx] || '';
                        const actual = activeTable.cells[rIdx][cIdx];
                        const isCorrect = isCellMatch(typed, actual);

                        return (
                          <td key={cIdx} className="p-2 text-center relative">
                            {/* Normal Input cells */}
                            <input
                              id={`study-cell-${rIdx}-${cIdx}`}
                              type="text"
                              value={typed}
                              onChange={e => handleStudyCellChange(rIdx, cIdx, e.target.value)}
                              onKeyDown={e => handleStudyCellKeyDown(e, rIdx, cIdx)}
                              className={`w-full max-w-[200px] mx-auto text-sm font-bold text-center px-3 py-2.5 rounded-xl border-2 outline-none focus:ring-2 focus:ring-indigo-500/15 focus:scale-102 transition-all ${
                                isStudyChecked
                                  ? isCorrect
                                    ? 'border-emerald-500 bg-emerald-50/20 text-emerald-600 dark:text-emerald-400'
                                    : 'border-rose-500 bg-rose-50/20 text-rose-600 dark:text-rose-400'
                                  : 'border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950 focus:border-indigo-500'
                              }`}
                              placeholder="..."
                              disabled={isStudyChecked && isCorrect}
                              autoComplete="off"
                            />

                            {/* Help answers reveal overlay helper */}
                            {showStudyAnswers && (
                              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-indigo-600 text-white rounded px-2.5 py-1 text-[10px] font-black pointer-events-none shadow-md">
                                {actual}
                              </div>
                            )}

                            {/* Feedback ticks/crosses */}
                            {isStudyChecked && (
                              <div className="absolute right-4 top-1/2 -translate-y-1/2 shrink-0 flex items-center gap-1 select-none pointer-events-none">
                                {isCorrect ? (
                                  <Check className="text-emerald-500" size={16} />
                                ) : (
                                  <div className="flex items-center gap-1">
                                    <X className="text-rose-500" size={16} />
                                    <span className="hidden lg:inline-block bg-slate-800 text-white dark:bg-white dark:text-black rounded px-1.5 py-0.5 text-[9px] font-mono font-bold shadow-sm">
                                      {actual}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Verification action toolbar */}
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between mt-2 bg-slate-50/70 dark:bg-zinc-900/40 border border-slate-200/50 dark:border-zinc-800/40 p-5 rounded-3xl">
              <div className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                {isStudyChecked ? (
                  wrongCount === 0 ? (
                    <span className="text-emerald-500 font-extrabold flex items-center gap-1.5">
                      ✓ Hervorragend! Du hast alle {activeTable.rows.length * activeTable.cols.length} Felder richtig gelöst.
                    </span>
                  ) : (
                    <span className="text-rose-500 font-bold flex items-center gap-1">
                      ✗ Da sind noch Fehler. Du hast {wrongCount} von {activeTable.rows.length * activeTable.cols.length} Feldern falsch ausgefüllt. Versuche es weiter!
                    </span>
                  )
                ) : (
                  <span>
                    Fülle das Raster aus! Nutze <kbd className="bg-slate-100 border px-1 rounded shadow-sm text-slate-600 font-bold font-mono">Pfeiltasten</kbd> und <kbd className="bg-slate-100 border px-1 rounded shadow-sm text-slate-600 font-bold font-mono">Enter</kbd> zur superleichten Rasterführung.
                  </span>
                )}
              </div>

              <div className="flex gap-2 w-full sm:w-auto shrink-0 justify-end">
                <button
                  onClick={checkStudySession}
                  className="px-6 py-3 bg-indigo-650 hover:bg-indigo-650 text-white rounded-2xl text-xs font-black shadow-md flex items-center gap-1 transition-all active:scale-98 w-full sm:w-auto justify-center"
                >
                  <HelpCircle size={15} />
                  Antworten überprüfen
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
