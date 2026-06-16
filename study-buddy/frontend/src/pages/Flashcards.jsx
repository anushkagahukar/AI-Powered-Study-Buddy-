import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { CreditCard, Plus, Trash2, ChevronLeft, ChevronRight, RotateCcw, Lightbulb } from 'lucide-react';

function FlashCard({ card, index, total }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="flashcard-container w-full" style={{ height: '260px' }}>
      <div className={`flashcard w-full h-full cursor-pointer ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)}>
        <div className="flashcard-front absolute inset-0 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex flex-col items-center justify-center p-8 text-white shadow-lg">
          <p className="text-xs uppercase tracking-widest opacity-70 mb-4">Question {index + 1} of {total}</p>
          <p className="text-xl font-bold text-center leading-relaxed">{card.question}</p>
          {card.hint && <p className="text-sm opacity-70 mt-4 text-center">💡 Hint: {card.hint}</p>}
          <p className="text-xs opacity-50 mt-6">Click to reveal answer</p>
        </div>
        <div className="flashcard-back absolute inset-0 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex flex-col items-center justify-center p-8 text-white shadow-lg">
          <p className="text-xs uppercase tracking-widest opacity-70 mb-4">Answer</p>
          <p className="text-lg font-semibold text-center leading-relaxed">{card.answer}</p>
          <p className="text-xs opacity-50 mt-6">Click to go back</p>
        </div>
      </div>
    </div>
  );
}

export default function Flashcards() {
  const { language } = useAuth();
  const [sets, setSets] = useState([]);
  const [activeSet, setActiveSet] = useState(null);
  const [cards, setCards] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [topic, setTopic] = useState('');
  const [numCards, setNumCards] = useState(10);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [view, setView] = useState('list'); // list | study | generate

  useEffect(() => {
    api.get('/flashcard/sets').then(r => setSets(r.data.sets)).finally(() => setFetching(false));
  }, []);

  const generateCards = async (e) => {
    e.preventDefault();
    if (!topic.trim()) { toast.error('Please enter a topic'); return; }
    setLoading(true);
    try {
      const res = await api.post('/flashcard/generate', { topic, num_cards: numCards, language });
      setSets(prev => [{ id: res.data.set_id, title: res.data.title, created_at: new Date().toISOString() }, ...prev]);
      setCards(res.data.cards);
      setActiveSet({ id: res.data.set_id, title: res.data.title });
      setCurrentIdx(0);
      setView('study');
      toast.success(`${res.data.cards.length} flashcards created!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate flashcards');
    } finally {
      setLoading(false);
    }
  };

  const openSet = async (set) => {
    try {
      const res = await api.get(`/flashcard/sets/${set.id}`);
      setCards(res.data.set.cards);
      setActiveSet(set);
      setCurrentIdx(0);
      setView('study');
    } catch { toast.error('Failed to load flashcards'); }
  };

  const deleteSet = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/flashcard/sets/${id}`);
      setSets(prev => prev.filter(s => s.id !== id));
      toast.success('Flashcard set deleted');
    } catch { toast.error('Failed to delete'); }
  };

  if (view === 'study' && cards.length > 0) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => setView('list')} className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-blue-500 transition-colors">
            <ChevronLeft size={18} /> Back
          </button>
          <h2 className="font-bold text-slate-900 dark:text-white">{activeSet?.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{currentIdx + 1} / {cards.length}</p>
        </div>

        <FlashCard card={cards[currentIdx]} index={currentIdx} total={cards.length} />

        <div className="flex items-center justify-between mt-6">
          <button
            onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
            disabled={currentIdx === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors text-sm font-medium"
          >
            <ChevronLeft size={18} /> Prev
          </button>
          <button
            onClick={() => setCurrentIdx(0)}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-blue-500 hover:border-blue-400 transition-colors"
            title="Restart"
          >
            <RotateCcw size={18} />
          </button>
          <button
            onClick={() => setCurrentIdx(Math.min(cards.length - 1, currentIdx + 1))}
            disabled={currentIdx === cards.length - 1}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors text-sm font-medium"
          >
            Next <ChevronRight size={18} />
          </button>
        </div>

        <div className="mt-4 h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full">
          <div className="h-1.5 bg-indigo-500 rounded-full transition-all" style={{ width: `${((currentIdx + 1) / cards.length) * 100}%` }} />
        </div>

        {currentIdx === cards.length - 1 && (
          <div className="mt-6 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 text-center">
            <p className="font-semibold text-emerald-700 dark:text-emerald-300">🎉 You've completed all flashcards!</p>
            <button onClick={() => setCurrentIdx(0)} className="mt-2 text-sm text-emerald-600 dark:text-emerald-400 hover:underline">Study again</button>
          </div>
        )}
      </div>
    );
  }

  if (view === 'generate') {
    return (
      <div className="p-6 max-w-lg mx-auto">
        <div className="flex items-center gap-2 mb-6">
          <button onClick={() => setView('list')} className="text-slate-500 hover:text-blue-500 transition-colors"><ChevronLeft size={20} /></button>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Generate Flashcards</h1>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6">
          <form onSubmit={generateCards} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Topic</label>
              <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g., Human Anatomy, World History..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Number of Cards: <span className="text-purple-500 font-bold">{numCards}</span>
              </label>
              <input type="range" min="5" max="30" value={numCards} onChange={e => setNumCards(Number(e.target.value))} className="w-full accent-purple-500" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-semibold rounded-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2">
              {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full spinner" /> Generating...</> : <><Lightbulb size={18} /> Generate Flashcards</>}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
            <CreditCard size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Flashcards</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Interactive study cards</p>
          </div>
        </div>
        <button onClick={() => setView('generate')}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-500 to-purple-600 text-white font-semibold rounded-xl hover:from-purple-600 hover:to-purple-700 transition-all text-sm">
          <Plus size={16} /> New Set
        </button>
      </div>

      {fetching ? (
        <div className="text-center py-12"><div className="w-8 h-8 border-3 border-purple-500 border-t-transparent rounded-full spinner mx-auto" /></div>
      ) : sets.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
          <CreditCard size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
          <p className="font-semibold text-slate-700 dark:text-slate-300">No flashcard sets yet</p>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Create your first set to start studying</p>
          <button onClick={() => setView('generate')} className="mt-4 px-5 py-2 bg-purple-500 text-white rounded-xl text-sm font-medium hover:bg-purple-600 transition-colors">
            Create Flashcards
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {sets.map(set => (
            <div key={set.id} onClick={() => openSet(set)}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 cursor-pointer card-hover group">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-xl flex items-center justify-center mb-3">
                  <CreditCard size={18} className="text-purple-500" />
                </div>
                <button onClick={(e) => deleteSet(set.id, e)} className="text-slate-300 dark:text-slate-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 p-1">
                  <Trash2 size={16} />
                </button>
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm truncate">{set.title}</h3>
              <p className="text-xs text-slate-400 mt-1">{new Date(set.created_at).toLocaleDateString()}</p>
              <p className="text-xs text-purple-500 mt-2 font-medium group-hover:underline">Study now →</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
