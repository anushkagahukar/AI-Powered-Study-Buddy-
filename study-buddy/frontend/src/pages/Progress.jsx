import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { BarChart3, TrendingUp, AlertTriangle, Lightbulb, BookOpen } from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, LineElement, PointElement } from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import ReactMarkdown from 'react-markdown';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, LineElement, PointElement);

export default function Progress() {
  const [stats, setStats] = useState(null);
  const [advice, setAdvice] = useState('');
  const [loading, setLoading] = useState(true);
  const [adviceLoading, setAdviceLoading] = useState(false);

  useEffect(() => {
    api.get('/progress/dashboard').then(r => setStats(r.data)).finally(() => setLoading(false));
  }, []);

  const getWeakAdvice = async () => {
    setAdviceLoading(true);
    try {
      const res = await api.get('/progress/weak-topics-advice');
      setAdvice(res.data.advice);
    } catch { } finally { setAdviceLoading(false); }
  };

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full spinner" />
    </div>
  );

  if (!stats) return <div className="p-6 text-center text-slate-500">Failed to load progress data.</div>;

  const topicLabels = Object.keys(stats.topic_performance);
  const topicScores = Object.values(stats.topic_performance);

  const recentLabels = stats.recent_scores.slice(0, 7).map(s => s.topic.slice(0, 12)).reverse();
  const recentScores = stats.recent_scores.slice(0, 7).map(s => s.score).reverse();

  const diffData = {
    labels: ['Easy', 'Medium', 'Hard'],
    datasets: [{
      data: [stats.difficulty_breakdown.easy || 0, stats.difficulty_breakdown.medium || 0, stats.difficulty_breakdown.hard || 0],
      backgroundColor: ['#22c55e', '#f97316', '#ef4444'],
      borderWidth: 0,
    }]
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center">
          <BarChart3 size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Progress Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Track your learning journey</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Quizzes', value: stats.summary.total_quizzes, icon: BookOpen, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Average Score', value: `${stats.summary.average_score}%`, icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Notes Created', value: stats.summary.notes_count, icon: BarChart3, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' },
          { label: 'Flashcard Sets', value: stats.summary.flashcard_sets, icon: BarChart3, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700">
            <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
              <Icon size={20} className={color} />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Line chart - recent performance */}
        {recentScores.length > 0 && (
          <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5">
            <h2 className="font-bold text-slate-900 dark:text-white mb-4 text-sm">Recent Quiz Scores</h2>
            <Line
              data={{
                labels: recentLabels,
                datasets: [{
                  label: 'Score %',
                  data: recentScores,
                  borderColor: '#3b82f6',
                  backgroundColor: 'rgba(59,130,246,0.1)',
                  tension: 0.4,
                  fill: true,
                  pointBackgroundColor: '#3b82f6',
                }]
              }}
              options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, grid: { color: 'rgba(0,0,0,0.05)' } }, x: { grid: { display: false } } } }}
            />
          </div>
        )}

        {/* Doughnut - difficulty breakdown */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5">
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 text-sm">By Difficulty</h2>
          {(diffData.datasets[0].data.some(v => v > 0)) ? (
            <Doughnut data={diffData} options={{ responsive: true, plugins: { legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 12 } } }, cutout: '65%' }} />
          ) : (
            <div className="flex items-center justify-center h-32 text-slate-400 text-sm">No data yet</div>
          )}
        </div>
      </div>

      {/* Topic performance bar chart */}
      {topicLabels.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 mb-6">
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 text-sm">Performance by Topic</h2>
          <Bar
            data={{
              labels: topicLabels.map(l => l.length > 15 ? l.slice(0, 15) + '…' : l),
              datasets: [{
                label: 'Avg Score %',
                data: topicScores,
                backgroundColor: topicScores.map(s => s >= 80 ? '#22c55e' : s >= 60 ? '#f97316' : '#ef4444'),
                borderRadius: 8,
              }]
            }}
            options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, grid: { color: 'rgba(0,0,0,0.05)' } }, x: { grid: { display: false } } } }}
          />
        </div>
      )}

      {/* Weak topics */}
      {stats.weak_topics?.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" />
              <h2 className="font-bold text-slate-900 dark:text-white text-sm">Weak Topics</h2>
            </div>
            <button onClick={getWeakAdvice} disabled={adviceLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-60">
              <Lightbulb size={14} /> {adviceLoading ? 'Loading...' : 'Get AI Advice'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {stats.weak_topics.map(t => (
              <span key={t} className="px-3 py-1.5 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-xl text-xs font-medium">{t}</span>
            ))}
          </div>
          {advice && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
              <div className="prose-content text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
                <ReactMarkdown>{advice}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      )}

      {stats.summary.total_quizzes === 0 && (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
          <BarChart3 size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
          <p className="font-semibold text-slate-700 dark:text-slate-300">No quiz data yet</p>
          <p className="text-slate-400 text-sm mt-1">Take some quizzes to see your progress here</p>
        </div>
      )}
    </div>
  );
}
