import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Calendar, Plus, CheckCircle, Circle, ChevronDown, ChevronUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function Planner() {
  const { language } = useAuth();
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState({ subject: '', exam_date: '', current_level: 'beginner', hours_per_day: 2 });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [result, setResult] = useState(null);
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    api.get('/planner/plans').then(r => setPlans(r.data.plans)).finally(() => setFetching(false));
  }, []);

  const generatePlan = async (e) => {
    e.preventDefault();
    if (!form.subject || !form.exam_date) { toast.error('Subject and exam date are required'); return; }
    setLoading(true); setResult(null);
    try {
      const res = await api.post('/planner/generate', { ...form, language });
      setResult(res.data);
      const newPlan = { id: res.data.plan_id, subject: form.subject, exam_date: form.exam_date, plan_data: JSON.stringify(res.data.plan), created_at: new Date().toISOString(), tasks: [] };
      setPlans(prev => [newPlan, ...prev]);
      toast.success('Study plan generated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate plan');
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = async (taskId, planIdx, taskIdx) => {
    try {
      const res = await api.put(`/planner/tasks/${taskId}/toggle`);
      setPlans(prev => prev.map((p, pi) => {
        if (pi !== planIdx) return p;
        return { ...p, tasks: p.tasks.map((t, ti) => ti === taskIdx ? res.data.task : t) };
      }));
    } catch { toast.error('Failed to update task'); }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center">
          <Calendar size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Study Planner</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">AI-generated personalized study schedules</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 mb-6">
        <h2 className="font-bold text-slate-900 dark:text-white mb-4">Create New Study Plan</h2>
        <form onSubmit={generatePlan} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Subject / Topic</label>
            <input value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g., Mathematics, Physics, History..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Exam Date</label>
            <input type="date" value={form.exam_date} min={today} onChange={e => setForm({ ...form, exam_date: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Current Level</label>
            <select value={form.current_level} onChange={e => setForm({ ...form, current_level: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Hours per Day: <span className="text-teal-500 font-bold">{form.hours_per_day}h</span>
            </label>
            <input type="range" min="1" max="8" value={form.hours_per_day} onChange={e => setForm({ ...form, hours_per_day: Number(e.target.value) })}
              className="w-full accent-teal-500 mt-2" />
          </div>
          <div className="md:col-span-2">
            <button type="submit" disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white font-semibold rounded-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2">
              {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full spinner" /> Generating Plan...</> : <><Plus size={18} /> Generate Study Plan</>}
            </button>
          </div>
        </form>
      </div>

      {result && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 mb-6">
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 text-lg">📚 {form.subject} Study Plan</h2>
          {result.plan.overview && (
            <div className="bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-xl p-4 mb-4">
              <p className="text-sm text-teal-800 dark:text-teal-300">{result.plan.overview}</p>
            </div>
          )}
          {result.plan.topics?.length > 0 && (
            <div className="mb-4">
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm mb-2">📋 Topics to Cover</h3>
              <div className="flex flex-wrap gap-2">
                {result.plan.topics.map((t, i) => (
                  <span key={i} className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-medium">{t}</span>
                ))}
              </div>
            </div>
          )}
          {result.plan.weekly_schedule?.map((week, wi) => (
            <div key={wi} className="mb-3">
              <button onClick={() => setExpanded(p => ({ ...p, [`w${wi}`]: !p[`w${wi}`] }))}
                className="flex items-center justify-between w-full text-left font-semibold text-slate-800 dark:text-slate-200 text-sm mb-2 hover:text-teal-600 dark:hover:text-teal-400">
                <span>Week {week.week}: {week.theme}</span>
                {expanded[`w${wi}`] ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {expanded[`w${wi}`] && (
                <div className="space-y-1.5 ml-4">
                  {week.tasks?.map((task, ti) => (
                    <div key={ti} className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-700 rounded-xl">
                      <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 w-20 flex-shrink-0">{task.day}</span>
                      <span className="text-xs text-slate-700 dark:text-slate-300 flex-1">{task.task}</span>
                      <span className="text-xs text-slate-400 flex-shrink-0">{task.duration}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {result.plan.tips?.length > 0 && (
            <div className="mt-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
              <h3 className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-2">💡 Study Tips</h3>
              <ul className="space-y-1">
                {result.plan.tips.map((tip, i) => <li key={i} className="text-xs text-amber-700 dark:text-amber-400">• {tip}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {plans.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6">
          <h2 className="font-bold text-slate-900 dark:text-white mb-4">My Study Plans</h2>
          <div className="space-y-3">
            {plans.map((plan, pi) => (
              <div key={plan.id} className="border border-slate-100 dark:border-slate-700 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white text-sm">{plan.subject}</h3>
                    <p className="text-xs text-slate-400">Exam: {plan.exam_date}</p>
                  </div>
                  {plan.tasks?.length > 0 && (
                    <div className="text-right">
                      <p className="text-xs font-bold text-teal-500">{plan.tasks.filter(t => t.completed).length}/{plan.tasks.length}</p>
                      <p className="text-xs text-slate-400">tasks done</p>
                    </div>
                  )}
                </div>
                {plan.tasks?.length > 0 && (
                  <div className="space-y-1.5">
                    {plan.tasks.map((task, ti) => (
                      <button key={task.id} onClick={() => toggleTask(task.id, pi, ti)}
                        className="flex items-center gap-2 w-full text-left hover:bg-slate-50 dark:hover:bg-slate-700 p-1.5 rounded-lg transition-colors">
                        {task.completed ? <CheckCircle size={16} className="text-emerald-500 flex-shrink-0" /> : <Circle size={16} className="text-slate-300 dark:text-slate-600 flex-shrink-0" />}
                        <span className={`text-xs ${task.completed ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>{task.description}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
