import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FileText, Upload, Trash2, ChevronDown, ChevronUp, BookMarked } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function Notes() {
  const { language } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [result, setResult] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [textInput, setTextInput] = useState('');
  const [tab, setTab] = useState('file');
  const fileRef = useRef();

  useEffect(() => {
    api.get('/notes/').then(r => setNotes(r.data.notes)).finally(() => setFetching(false));
  }, []);

  const handleFileUpload = async (e) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (tab === 'file' && !file) { toast.error('Please select a file'); return; }
    if (tab === 'text' && !textInput.trim()) { toast.error('Please enter some text'); return; }

    setLoading(true); setResult(null);
    const formData = new FormData();
    formData.append('language', language);
    if (tab === 'file') {
      formData.append('file', file);
      formData.append('title', file.name);
    } else {
      formData.append('text', textInput);
      formData.append('title', 'Pasted Text');
    }

    try {
      const res = await api.post('/notes/summarize', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(res.data);
      setNotes(prev => [{ id: res.data.note_id, title: res.data.title, created_at: new Date().toISOString() }, ...prev]);
      toast.success('Notes summarized successfully!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to summarize');
    } finally {
      setLoading(false);
    }
  };

  const deleteNote = async (id) => {
    try {
      await api.delete(`/notes/${id}`);
      setNotes(prev => prev.filter(n => n.id !== id));
      toast.success('Note deleted');
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
          <FileText size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Notes Summarizer</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Upload PDF, DOCX, or TXT files for AI summaries</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 mb-6">
        <div className="flex gap-2 mb-5">
          {['file', 'text'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${tab === t ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'}`}>
              {t === 'file' ? '📄 Upload File' : '✏️ Paste Text'}
            </button>
          ))}
        </div>

        <form onSubmit={handleFileUpload}>
          {tab === 'file' ? (
            <div
              className="border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-xl p-8 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={32} className="mx-auto text-slate-400 mb-3" />
              <p className="font-medium text-slate-700 dark:text-slate-300">Click to upload or drag & drop</p>
              <p className="text-sm text-slate-400 mt-1">PDF, DOCX, TXT — Max 16MB</p>
              <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={() => {}} />
              {fileRef.current?.files?.[0] && (
                <p className="mt-3 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                  Selected: {fileRef.current.files[0].name}
                </p>
              )}
            </div>
          ) : (
            <textarea
              value={textInput}
              onChange={e => setTextInput(e.target.value)}
              placeholder="Paste your study notes here..."
              rows={8}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm resize-none"
            />
          )}

          <button
            type="submit" disabled={loading}
            className="mt-4 w-full py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full spinner" /> Summarizing...</> : <><BookMarked size={18} /> Generate Summary</>}
          </button>
        </form>
      </div>

      {result && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 mb-6">
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 text-lg">{result.title}</h2>
          <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
            <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3">
              <p className="text-slate-500 dark:text-slate-400">Word Count</p>
              <p className="font-bold text-slate-900 dark:text-white">{result.word_count?.toLocaleString()}</p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3">
              <p className="text-slate-500 dark:text-slate-400">File Type</p>
              <p className="font-bold text-slate-900 dark:text-white uppercase">{result.file_type}</p>
            </div>
          </div>
          <div className="mb-4">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2 text-sm">📋 Summary</h3>
            <div className="prose-content text-slate-700 dark:text-slate-300 text-sm leading-relaxed bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4">
              <ReactMarkdown>{result.summary}</ReactMarkdown>
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2 text-sm">📝 Revision Notes</h3>
            <div className="prose-content text-slate-700 dark:text-slate-300 text-sm leading-relaxed bg-purple-50 dark:bg-purple-900/20 rounded-xl p-4">
              <ReactMarkdown>{result.revision_notes}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}

      {/* Saved notes */}
      {notes.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6">
          <h2 className="font-bold text-slate-900 dark:text-white mb-4">Saved Notes ({notes.length})</h2>
          <div className="space-y-2">
            {notes.map(note => (
              <div key={note.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors">
                <div className="flex items-center gap-3">
                  <FileText size={16} className="text-emerald-500 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-200 text-sm truncate max-w-xs">{note.title}</p>
                    <p className="text-xs text-slate-400">{new Date(note.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <button onClick={() => deleteNote(note.id)} className="text-slate-400 hover:text-red-500 transition-colors p-1">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
