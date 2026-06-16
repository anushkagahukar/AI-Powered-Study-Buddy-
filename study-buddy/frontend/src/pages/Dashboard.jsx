import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { Brain, FileText, BookOpen, CreditCard, MessageCircle, Calendar, BarChart3, TrendingUp, AlertTriangle, Star } from 'lucide-react';

const featureCards = [
  { to: '/explain', icon: Brain, label: 'AI Explain', desc: 'Understand any topic instantly', color: 'from-blue-500 to-blue-600' },
  { to: '/notes', icon: FileText, label: 'Notes Summarizer', desc: 'Summarize PDFs & documents', color: 'from-emerald-500 to-emerald-600' },
  { to: '/quiz', icon: BookOpen, label: 'Quiz Generator', desc: 'Test your knowledge', color: 'from-orange-500 to-orange-600' },
  { to: '/flashcards', icon: CreditCard, label: 'Flashcards', desc: 'Study with interactive cards', color: 'from-purple-500 to-purple-600' },
  { to: '/chatbot', icon: MessageCircle, label: 'AI Chatbot', desc: 'Solve doubts instantly', color: 'from-pink-500 to-pink-600' },
  { to: '/planner', icon: Calendar, label: 'Study Planner', desc: 'Plan your study schedule', color: 'from-teal-500 to-teal-600' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/progress/dashboard').then(r => setStats(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {greeting}, <span className="gradient-text">{user?.username}</span>! 👋
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Ready to learn something new today?</p>
      </div>

      {/* Stats row */}
      {!loading && stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Quizzes Taken', value: stats.summary.total_quizzes, icon: BookOpen, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
            { label: 'Avg. Score', value: `${stats.summary.average_score}%`, icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
            { label: 'Notes Saved', value: stats.summary.notes_count, icon: FileText, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' },
            { label: 'Flashcard Sets', value: stats.summary.flashcard_sets, icon: CreditCard, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700 card-hover">
              <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
                <Icon size={20} className={color} />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Weak topics alert */}
      {stats?.weak_topics?.length > 0 && (
        <div className="mb-8 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle size={20} className="text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm">Topics Needing Attention</p>
            <p className="text-amber-700 dark:text-amber-400 text-xs mt-1">
              Focus more on: <span className="font-medium">{stats.weak_topics.join(', ')}</span>
            </p>
          </div>
        </div>
      )}

      {/* Feature cards */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">What would you like to do?</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featureCards.map(({ to, icon: Icon, label, desc, color }) => (
            <Link
              key={to} to={to}
              className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 card-hover group"
            >
              <div className={`w-12 h-12 bg-gradient-to-br ${color} rounded-xl flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform duration-200`}>
                <Icon size={22} className="text-white" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">{label}</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">{desc}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent scores */}
      {stats?.recent_scores?.length > 0 && (
        <div className="mt-8 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Star size={18} className="text-yellow-500" />
            <h2 className="font-bold text-slate-900 dark:text-white">Recent Quiz Performance</h2>
          </div>
          <div className="space-y-2">
            {stats.recent_scores.slice(0, 5).map((s, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-slate-700 dark:text-slate-300 font-medium truncate">{s.topic}</span>
                    <span className={`text-sm font-bold ${s.score >= 80 ? 'text-emerald-500' : s.score >= 60 ? 'text-orange-500' : 'text-red-500'}`}>{s.score}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full">
                    <div
                      className={`h-1.5 rounded-full ${s.score >= 80 ? 'bg-emerald-500' : s.score >= 60 ? 'bg-orange-500' : 'bg-red-500'}`}
                      style={{ width: `${s.score}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
