import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { BookOpen, CheckCircle, XCircle, Trophy, RotateCcw, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700' },
  { id: 'medium', label: 'Medium', color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-700' },
  { id: 'hard', label: 'Hard', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-700' },
];

export default function Quiz() {
  const { language } = useAuth();
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [numQuestions, setNumQuestions] = useState(10);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState('setup'); // setup | quiz | result

  const generateQuiz = async (e) => {
    e.preventDefault();
    if (!topic.trim()) { toast.error('Please enter a topic'); return; }
    setLoading(true);
    try {
      const res = await api.post('/quiz/generate', { topic, difficulty, num_questions: numQuestions, language });
      setQuestions(res.data.questions);
      setAnswers({});
      setSubmitted(false);
      setPhase('quiz');
      toast.success(`${res.data.questions.length} questions generated!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (qIdx, option) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [qIdx]: option }));
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) {
      toast.error(`Please answer all ${questions.length} questions`);
      return;
    }
    const correct = questions.filter((q, i) => answers[i] === q.correct_answer).length;
    setScore(correct);
    setSubmitted(true);
    setPhase('result');
    try {
      await api.post('/quiz/submit', {
        topic, difficulty,
        score: correct,
        total_questions: questions.length,
        questions
      });
    } catch {}
  };

  const reset = () => { setPhase('setup'); setQuestions([]); setAnswers({}); setScore(null); setSubmitted(false); };

  const percentage = score !== null ? Math.round((score / questions.length) * 100) : 0;

  if (phase === 'result') {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-8 text-center mb-6">
          <Trophy size={48} className={`mx-auto mb-4 ${percentage >= 80 ? 'text-yellow-500' : percentage >= 60 ? 'text-orange-500' : 'text-slate-400'}`} />
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">{score}/{questions.length}</h2>
          <p className={`text-5xl font-extrabold mb-3 ${percentage >= 80 ? 'text-emerald-500' : percentage >= 60 ? 'text-orange-500' : 'text-red-500'}`}>{percentage}%</p>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            {percentage >= 80 ? '🎉 Excellent! You mastered this topic!' : percentage >= 60 ? '👍 Good job! Review the missed questions.' : '📚 Keep practicing! Focus on weak areas.'}
          </p>
          <button onClick={reset} className="px-6 py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl transition-colors flex items-center gap-2 mx-auto">
            <RotateCcw size={16} /> Take Another Quiz
          </button>
        </div>
        <div className="space-y-4">
          {questions.map((q, i) => {
            const isCorrect = answers[i] === q.correct_answer;
            return (
              <div key={i} className={`bg-white dark:bg-slate-800 rounded-xl border-2 p-5 ${isCorrect ? 'border-emerald-200 dark:border-emerald-800' : 'border-red-200 dark:border-red-800'}`}>
                <div className="flex items-start gap-2 mb-3">
                  {isCorrect ? <CheckCircle size={18} className="text-emerald-500 flex-shrink-0 mt-0.5" /> : <XCircle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />}
                  <p className="font-medium text-slate-900 dark:text-white text-sm">{q.question}</p>
                </div>
                <div className="space-y-1.5 ml-6 mb-3">
                  {q.options.map(opt => (
                    <div key={opt} className={`px-3 py-2 rounded-lg text-sm ${
                      opt === q.correct_answer ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 font-medium' :
                      opt === answers[i] && !isCorrect ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' :
                      'text-slate-600 dark:text-slate-400'
                    }`}>{opt}</div>
                  ))}
                </div>
                {q.explanation && (
                  <div className="ml-6 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700 rounded-lg p-2">
                    💡 {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (phase === 'quiz') {
    const answered = Object.keys(answers).length;
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{topic}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 capitalize">{difficulty} · {questions.length} questions</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-blue-500">{answered}/{questions.length}</p>
            <p className="text-xs text-slate-400">answered</p>
          </div>
        </div>
        <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full mb-6">
          <div className="h-2 bg-blue-500 rounded-full transition-all" style={{ width: `${(answered / questions.length) * 100}%` }} />
        </div>
        <div className="space-y-5">
          {questions.map((q, i) => (
            <div key={i} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5">
              <p className="font-semibold text-slate-900 dark:text-white text-sm mb-3">
                <span className="text-blue-500 mr-2">Q{i + 1}.</span>{q.question}
              </p>
              <div className="space-y-2">
                {q.options.map(opt => (
                  <button
                    key={opt}
                    onClick={() => handleAnswer(i, opt)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm transition-all border-2 ${
                      answers[i] === opt
                        ? 'bg-blue-500 text-white border-blue-500'
                        : 'border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                    }`}
                  >{opt}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={reset} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-medium transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
          >
            <Zap size={16} /> Submit Quiz ({answered}/{questions.length})
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
          <BookOpen size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Quiz Generator</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">AI-generated MCQs on any topic</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6">
        <form onSubmit={generateQuiz} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Topic</label>
            <input
              value={topic} onChange={e => setTopic(e.target.value)}
              placeholder="e.g., World War II, Algebra, Python Programming..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Difficulty</label>
            <div className="grid grid-cols-3 gap-3">
              {DIFFICULTIES.map(({ id, label, color }) => (
                <button key={id} type="button" onClick={() => setDifficulty(id)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${difficulty === id ? color : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Number of Questions: <span className="text-orange-500 font-bold">{numQuestions}</span>
            </label>
            <input type="range" min="5" max="20" value={numQuestions} onChange={e => setNumQuestions(Number(e.target.value))}
              className="w-full accent-orange-500" />
            <div className="flex justify-between text-xs text-slate-400 mt-1"><span>5</span><span>20</span></div>
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold rounded-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2">
            {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full spinner" /> Generating Quiz...</> : <><Zap size={18} /> Generate Quiz</>}
          </button>
        </form>
      </div>
    </div>
  );
}
