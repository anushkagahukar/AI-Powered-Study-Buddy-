import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { MessageCircle, Send, Plus, Trash2, Bot, User } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function Chatbot() {
  const { language } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    api.get('/chatbot/sessions').then(r => {
      setSessions(r.data.sessions);
      if (r.data.sessions.length > 0) loadSession(r.data.sessions[0]);
    }).finally(() => setFetching(false));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadSession = async (session) => {
    setActiveSession(session);
    try {
      const res = await api.get(`/chatbot/sessions/${session.id}/messages`);
      setMessages(res.data.messages);
    } catch { toast.error('Failed to load messages'); }
  };

  const createSession = async () => {
    try {
      const res = await api.post('/chatbot/sessions', { title: 'New Chat' });
      const newSession = res.data.session;
      setSessions(prev => [newSession, ...prev]);
      setActiveSession(newSession);
      setMessages([]);
    } catch { toast.error('Failed to create session'); }
  };

  const deleteSession = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/chatbot/sessions/${id}`);
      setSessions(prev => prev.filter(s => s.id !== id));
      if (activeSession?.id === id) { setActiveSession(null); setMessages([]); }
      toast.success('Chat deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || !activeSession) return;
    if (!activeSession) { toast.error('Please select or create a chat session'); return; }
    const msg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { id: Date.now(), role: 'user', content: msg, created_at: new Date().toISOString() }]);
    setLoading(true);
    try {
      const res = await api.post(`/chatbot/sessions/${activeSession.id}/send`, { message: msg, language });
      setMessages(prev => prev.filter(m => m.id !== prev[prev.length - 1].id));
      setMessages(prev => [...prev, res.data.user_message, res.data.assistant_message]);
      setSessions(prev => prev.map(s => s.id === activeSession.id ? { ...s, title: res.data.user_message.content.slice(0, 40) + '...' } : s));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send message');
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full" style={{ height: 'calc(100vh - 60px)' }}>
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col hidden md:flex">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <button onClick={createSession}
            className="w-full flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-pink-500 to-pink-600 text-white font-semibold rounded-xl hover:from-pink-600 hover:to-pink-700 transition-all text-sm">
            <Plus size={16} /> New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.map(s => (
            <div key={s.id} onClick={() => loadSession(s)}
              className={`flex items-center justify-between p-3 rounded-xl cursor-pointer group transition-colors ${activeSession?.id === s.id ? 'bg-pink-50 dark:bg-pink-900/20 text-pink-700 dark:text-pink-300' : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
              <div className="flex items-center gap-2 min-w-0">
                <MessageCircle size={15} className="flex-shrink-0" />
                <span className="text-xs truncate">{s.title}</span>
              </div>
              <button onClick={(e) => deleteSession(s.id, e)} className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-all p-0.5">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {sessions.length === 0 && !fetching && (
            <p className="text-xs text-slate-400 text-center py-4">No chats yet</p>
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl flex items-center justify-center">
              <Bot size={18} className="text-white" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 dark:text-white text-sm">Study Buddy AI</h1>
              <p className="text-xs text-emerald-500 font-medium">● Online</p>
            </div>
          </div>
          <button onClick={createSession} className="md:hidden flex items-center gap-1 text-xs text-pink-500 font-medium">
            <Plus size={14} /> New
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {!activeSession ? (
            <div className="text-center py-16">
              <Bot size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
              <p className="font-semibold text-slate-700 dark:text-slate-300">Start a new conversation</p>
              <p className="text-slate-400 text-sm mt-1">Ask me anything about your studies!</p>
              <button onClick={createSession} className="mt-4 px-5 py-2 bg-pink-500 text-white rounded-xl text-sm font-medium hover:bg-pink-600 transition-colors">
                New Chat
              </button>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-slate-400 text-sm">Say hello! Ask me any academic question.</p>
              <div className="grid grid-cols-2 gap-2 mt-4 max-w-sm mx-auto">
                {['Explain Photosynthesis', 'What is Newton\'s 3rd law?', 'Explain the water cycle', 'What is Machine Learning?'].map(q => (
                  <button key={q} onClick={() => setInput(q)}
                    className="text-xs text-left p-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-pink-900/20 hover:text-pink-600 dark:hover:text-pink-400 transition-colors">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={msg.id || i} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 bg-gradient-to-br from-pink-500 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot size={16} className="text-white" />
                  </div>
                )}
                <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm ${msg.role === 'user'
                  ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-tr-sm'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-sm'}`}>
                  {msg.role === 'assistant' ? (
                    <div className="prose-content text-sm leading-relaxed"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
                  ) : (
                    <p>{msg.content}</p>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 bg-gradient-to-br from-slate-400 to-slate-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <User size={16} className="text-white" />
                  </div>
                )}
              </div>
            ))
          )}
          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-pink-500 to-pink-600 rounded-full flex items-center justify-center">
                <Bot size={16} className="text-white" />
              </div>
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1 items-center">
                  <div className="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <form onSubmit={sendMessage} className="flex gap-3">
            <input
              value={input} onChange={e => setInput(e.target.value)}
              placeholder="Ask me anything about your studies..."
              disabled={!activeSession || loading}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm disabled:opacity-50"
            />
            <button type="submit" disabled={!input.trim() || !activeSession || loading}
              className="px-4 py-2.5 bg-gradient-to-r from-pink-500 to-pink-600 text-white rounded-xl hover:from-pink-600 hover:to-pink-700 disabled:opacity-50 transition-all">
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
