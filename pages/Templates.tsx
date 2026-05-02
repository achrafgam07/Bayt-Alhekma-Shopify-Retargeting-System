
import React, { useState, useEffect, useRef } from 'react';
import { Copy, X, Save, Loader2, Plus, Edit, Smartphone, Type, AlertTriangle, RotateCw } from 'lucide-react';
import { Template } from '../types';
import { api } from '../services/api';
import { translations, Language } from '../utils/translations';

interface TemplatesProps {
  language: Language;
}

// Only working variables - confirmed to work in backend
const PLACEHOLDERS = [
  { label: 'Name', value: '{name}' },
  { label: 'Order Number', value: '{order_number}' },
  { label: 'Store URL', value: '{store_url}' },
  
];

const Templates: React.FC<TemplatesProps> = ({ language }) => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Partial<Template>>({});
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const t = translations[language].templates;

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getTemplates();
      setTemplates(data);
    } catch (e: any) {
      console.error(e);
      setError(e.message || 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (template: Template) => {
    setEditingTemplate(template);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setEditingTemplate({
      language: 'fr', // Hidden field, not used anymore
      body: '',
      send_time: '09:00' // Default to 9 AM
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingTemplate.id) {
        // Update
        const updated = await api.updateTemplate(editingTemplate.id, {
            name: editingTemplate.name,
            language: editingTemplate.language,
            body: editingTemplate.body,
            send_time: editingTemplate.send_time || '09:00'
        });
        setTemplates(prev => prev.map(t => t.id === updated.id ? updated : t));
      } else {
        // Create
        if (!editingTemplate.key || !editingTemplate.name || !editingTemplate.body) return;
        const created = await api.createTemplate({
            key: editingTemplate.key,
            name: editingTemplate.name,
            language: editingTemplate.language as 'ar' | 'fr' | 'en',
            body: editingTemplate.body,
            send_time: editingTemplate.send_time || '09:00'
        });
        setTemplates(prev => [created, ...prev]);
      }
      setIsModalOpen(false);
    } catch (e) {
        console.error(e);
        alert('Failed to save template. Ensure the Key is unique.');
    }
  };

  const insertPlaceholder = (placeholder: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      // Fallback if ref is not available
      setEditingTemplate(prev => ({
        ...prev,
        body: (prev.body || '') + placeholder
      }));
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentBody = editingTemplate.body || '';
    const newBody = currentBody.substring(0, start) + placeholder + currentBody.substring(end);

    setEditingTemplate(prev => ({ ...prev, body: newBody }));

    // Restore focus and move cursor after state update
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + placeholder.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  if (loading) {
    return (
     <div className="h-96 flex flex-col items-center justify-center text-slate-400">
       <Loader2 className="animate-spin mb-4" size={32} />
       <p className="font-medium">Loading templates...</p>
     </div>
   );
 }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <div className="p-4 bg-red-50 rounded-full mb-4">
          <AlertTriangle className="h-8 w-8 text-red-500" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">Connection Error</h3>
        <p className="text-slate-500 max-w-sm mb-6">{error}</p>
        <button 
          onClick={loadTemplates}
          className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-2"
        >
          <RotateCw size={16} /> Retry Connection
        </button>
      </div>
    );
  }

  // Preview formatting - only working variables
  const getPreviewBody = () => {
    let body = editingTemplate.body || '';
    
    const replacements: Record<string, string> = {
      '{name}': 'Ahmed',
      '{order_number}': '#12345',
      '{store_url}': 'https://baytalhekmaofficiel.com',    };

    Object.entries(replacements).forEach(([key, val]) => {
      // Use regex with 'g' flag to replace all occurrences
      body = body.replace(new RegExp(key, 'g'), val);
    });
    
    return body;
  };

  return (
    <div className="space-y-8">
       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{t.title}</h1>
          <p className="text-slate-500 mt-2 text-lg">{t.subtitle}</p>
        </div>
        <button 
          onClick={handleCreate}
          className="px-6 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 font-semibold transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-2"
        >
          <Plus size={20} /> {t.newTemplate}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map(template => (
          <div key={template.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col h-full group hover:shadow-md hover:border-emerald-200 transition-all duration-300">
            <div className="p-5 border-b border-slate-100 flex justify-between items-start bg-slate-50/50">
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900 text-lg">{template.name}</h3>
                <code className="text-xs text-slate-500 block bg-white px-2 py-0.5 rounded border border-slate-200 w-fit">{template.key}</code>
                {template.send_time && (
                  <span className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    ⏰ {template.send_time}
                  </span>
                )}
              </div>
            </div>
            
            <div className="p-6 flex-1 bg-slate-50/30 relative flex flex-col">
              <div 
                className="flex-1 p-4 bg-white rounded-xl border border-slate-200 shadow-sm text-slate-700 whitespace-pre-wrap text-sm leading-relaxed text-left"
                dir="ltr"
              >
                {template.body}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex items-center justify-end bg-white">
              <button 
                onClick={() => handleEdit(template)}
                className="text-slate-600 hover:text-emerald-600 font-semibold text-sm flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <Edit size={16} /> {t.edit}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Edit/Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                {editingTemplate.id ? <Edit size={20} className="text-emerald-600" /> : <Plus size={20} className="text-emerald-600" />}
                {editingTemplate.id ? t.modal.editTitle : t.modal.newTitle}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-2">
              {/* Left Column: Form */}
              <div className="p-6 lg:p-8 space-y-6 overflow-y-auto border-r border-slate-100">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-slate-700">{t.modal.nameLabel}</label>
                      <input 
                        type="text" 
                        value={editingTemplate.name || ''}
                        onChange={e => setEditingTemplate({...editingTemplate, name: e.target.value})}
                        placeholder="e.g. Abandoned Cart 1"
                        className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-slate-900 placeholder:text-slate-400 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-slate-700">{t.modal.keyLabel}</label>
                      <input 
                        type="text" 
                        value={editingTemplate.key || ''}
                        onChange={e => setEditingTemplate({...editingTemplate, key: e.target.value})}
                        placeholder="e.g. abandoned_5min_ar"
                        disabled={!!editingTemplate.id}
                        className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none font-mono text-sm disabled:bg-slate-50 disabled:text-slate-500 text-slate-900 placeholder:text-slate-400 transition-all shadow-sm"
                      />
                    </div>
                  
                    {/* Language field hidden - no longer needed, all templates work for all languages */}
                    <input type="hidden" value={editingTemplate.language || 'fr'} />

                    <div className="space-y-2">
                        <div className="flex items-center gap-3 mb-2">
                          <label className="block text-sm font-semibold text-slate-700 flex-1">{t.modal.sendTimeLabel}</label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                              type="checkbox"
                              checked={editingTemplate.send_time === '00:00'}
                              onChange={e => {
                                setEditingTemplate({
                                  ...editingTemplate, 
                                  send_time: e.target.checked ? '00:00' : '09:00'
                                });
                              }}
                              className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500"
                            />
                            <span className="text-sm font-medium text-slate-700">Send Immediately</span>
                          </label>
                        </div>
                        <input 
                          type="time" 
                          value={editingTemplate.send_time === '00:00' ? '09:00' : (editingTemplate.send_time || '09:00')}
                          onChange={e => setEditingTemplate({...editingTemplate, send_time: e.target.value})}
                          disabled={editingTemplate.send_time === '00:00'}
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-slate-900 transition-all shadow-sm disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                        />
                        <p className="text-xs text-slate-500 mt-1">
                          {editingTemplate.send_time === '00:00' 
                            ? '⚡ This template will send immediately when triggered (no time restriction)'
                            : t.modal.sendTimeHelp
                          }
                        </p>
                    </div>

                    <div className="space-y-2 pt-2">
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-semibold text-slate-700">{t.modal.bodyLabel}</label>
                            <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                {(editingTemplate.body || '').length} chars
                            </span>
                        </div>
                        <div className="relative">
                            <textarea 
                              ref={textareaRef}
                              value={editingTemplate.body || ''}
                              onChange={e => setEditingTemplate({...editingTemplate, body: e.target.value})}
                              rows={8}
                              dir="ltr"
                              className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none resize-none font-sans text-base text-slate-900 placeholder:text-slate-400 shadow-sm transition-all"
                              placeholder="Type your message here..."
                            />
                        </div>
                        
                        {/* Variables Toolbar */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2 px-1">
                            {t.modal.variableNote}
                          </span>
                          <div className="flex flex-wrap gap-2">
                              {PLACEHOLDERS.map((ph) => (
                                <button 
                                    key={ph.value}
                                    onClick={() => insertPlaceholder(ph.value)}
                                    className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 hover:border-emerald-200 text-slate-600 hover:text-emerald-700 rounded-lg border border-slate-200 transition-all text-xs font-medium font-mono flex items-center gap-1.5 shadow-sm group"
                                    title={`Insert ${ph.value}`}
                                >
                                    <Plus size={10} className="text-slate-400 group-hover:text-emerald-500" />
                                    {ph.label}
                                </button>
                              ))}
                          </div>
                        </div>
                    </div>
                </div>
              </div>

              {/* Right Column: Phone Preview */}
              <div className="bg-slate-50 flex flex-col items-center justify-center p-8 overflow-y-auto">
                <div className="mb-6 flex items-center gap-2 text-slate-400 text-sm font-medium">
                  <Smartphone size={16} /> {t.preview}
                </div>
                
                {/* Phone Mockup */}
                <div className="w-[300px] h-[580px] bg-slate-900 rounded-[40px] shadow-2xl p-3 relative border-4 border-slate-800">
                  {/* Notch & Sensors */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-b-2xl z-20"></div>
                  
                  {/* Screen */}
                  <div className="w-full h-full bg-slate-100 rounded-[32px] overflow-hidden flex flex-col relative z-10">
                    
                    {/* Status Bar */}
                    <div className="h-10 bg-white flex items-center justify-between px-6 pt-2">
                       <span className="text-[10px] font-bold text-slate-900">9:41</span>
                       <div className="flex gap-1.5">
                         <div className="w-3 h-3 bg-slate-800 rounded-full opacity-20"></div>
                         <div className="w-3 h-3 bg-slate-800 rounded-full opacity-20"></div>
                         <div className="w-4 h-2.5 border border-slate-400 rounded-[2px] relative">
                           <div className="absolute inset-0.5 bg-slate-800"></div>
                         </div>
                       </div>
                    </div>

                    {/* Chat Header */}
                    <div className="h-14 bg-slate-100/80 backdrop-blur-md border-b border-slate-200 flex items-center px-4 gap-3">
                       <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center text-[10px] font-bold text-slate-600">
                         BA
                       </div>
                       <div className="flex-1">
                          <div className="text-xs font-bold text-slate-900">Bayt Alhekma</div>
                          <div className="text-[9px] text-slate-500">Sender: BAYT</div>
                       </div>
                    </div>

                    {/* Chat Area */}
                    <div className="flex-1 p-4 bg-white overflow-y-auto flex flex-col gap-4">
                       <div className="text-center text-[10px] text-slate-400 my-2">Today 9:41 AM</div>
                       
                       {/* The Message Bubble */}
                       <div className={`max-w-[85%] p-3.5 rounded-2xl shadow-sm text-sm leading-snug break-words animate-in slide-in-from-bottom-2 duration-300
                         ${editingTemplate.language === 'ar' 
                            ? 'self-end bg-emerald-500 text-white rounded-tr-sm text-right' // Outgoing is usually right
                            : 'self-start bg-slate-100 text-slate-800 rounded-tl-sm text-left' // Simulating incoming for contrast or sender? Actually marketing SMS are incoming to user.
                         }
                         ${editingTemplate.language === 'ar' ? 'self-start bg-slate-200 text-slate-800 rounded-tl-sm' : 'self-start bg-slate-200 text-slate-800 rounded-tl-sm'}
                       `}
                       dir={editingTemplate.language === 'ar' ? 'rtl' : 'ltr'}
                       >
                         {getPreviewBody() || <span className="opacity-40 italic">Message empty...</span>}
                       </div>
                       
                       <div className="text-[9px] text-slate-400 px-1 mt-[-10px] self-start">
                         {t.simulatedMsg}
                       </div>
                    </div>
                  </div>
                </div>
                
                <p className="text-xs text-slate-400 mt-6 max-w-xs text-center">
                  {t.previewNote}
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3 shrink-0">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2.5 text-slate-700 font-semibold hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors"
              >
                {t.modal.cancel}
              </button>
              <button 
                onClick={handleSave}
                className="px-6 py-2.5 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2"
              >
                <Save size={18} /> {t.modal.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Templates;
