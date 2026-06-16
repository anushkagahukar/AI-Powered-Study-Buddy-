import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Brain, Sparkles, BookOpen, GraduationCap, Mic, MicOff, Copy, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const MODES = [
  { id: 'simple', label: 'Simple', icon: Sparkles, desc: 'Easy to understand', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700' },
  { id: 'detailed', label: 'Detailed', icon: BookOpen, desc: 'In-depth coverage', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700' },
  { id: 'exam', label: 'Exam Mode', icon: GraduationCap, desc: 'Exam preparation', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-700' },
];

export default function Explain() {
  const { language } = useAuth();
  const [topic, setTopic] = useState('');
  const [mode, setMode] = useState('simple');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleExplain = async (e) => {
    e.preventDefault();
    if (!topic.trim()) { toast.error('Please enter a topic'); return; }
    setLoading(true); setResult('');
    try {
      const res = await api.post('/ai/explain', { topic, mode, language });
      setResult(res.data.explanation);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to get explanation');
    } finally {
      setLoading(false);
    }
  };

  const handleVoice = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      toast.error('Voice recognition not supported in this browser'); return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recog = new SpeechRecognition();
    recog.lang = language === 'hindi' ? 'hi-IN' : language === 'marathi' ? 'mr-IN' : 'en-US';
    recog.onstart = () => setListening(true);
    recog.onresult = (e) => { setTopic(e.results[0][0].transcript); setListening(false); };
    recog.onerror = () => { setListening(false); toast.error('Voice recognition error'); };
    recog.onend = () => setListening(false);
    recog.start();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
            <Brain size={20} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">AI Topic Explainer</h1>
        </div>
        <p className="text-slate-500 dark:text-slate-400">Get AI-powered explanations tailored to your learning style</p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 mb-6">
        <form onSubmit={handleExplain}>
          <div className="mb-5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Topic or Question</label>
            <div className="relative">
              <input
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="e.g., Photosynthesis, Newton's Laws, Pythagoras Theorem..."
                className="w-full pr-12 pl-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <button
                type="button" onClick={handleVoice}
                className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors ${listening ? 'text-red-500 bg-red-50 dark:bg-red-900/20' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20'}`}
                title="Voice input"
              >
                {listening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
            </div>
            {listening && <p className="text-xs text-red-500 mt-1 animate-pulse">🎤 Listening... speak now</p>}
          </div>

          <div className="mb-5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Explanation Mode</label>
            <div className="grid grid-cols-3 gap-3">
              {MODES.map(({ id, label, icon: Icon, desc, color }) => (
                <button
                  key={id} type="button"
                  onClick={() => setMode(id)}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${
                    mode === id ? color + ' border-current' : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
                  }`}
                >
                  <Icon size={18} className="mb-1.5" />
                  <p className="font-semibold text-sm">{label}</p>
                  <p className="text-xs opacity-75 mt-0.5 hidden sm:block">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all disabled:opacity-60 shadow-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full spinner" /> Generating explanation...</>
            ) : (
              <><Sparkles size={18} /> Explain This Topic</>
            )}
          </button>
        </form>
      </div>

      {result && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-blue-500" />
              <h2 className="font-bold text-slate-900 dark:text-white">Explanation: {topic}</h2>
            </div>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-blue-500 px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              {copied ? <><Check size={14} className="text-emerald-500" /> Copied!</> : <><Copy size={14} /> Copy</>}
            </button>
          </div>
          <div className="prose-content text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
            <ReactMarkdown>{result}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
