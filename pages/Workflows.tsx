
import React, { useState, useEffect } from 'react';
import { Play, Pause, Edit, Clock, Zap, Loader2, AlertTriangle, Plus, X, Save, Check, Search, RotateCw } from 'lucide-react';
import { Workflow } from '../types';
import { api } from '../services/api';
import { translations, Language } from '../utils/translations';

interface WorkflowsProps {
  language: Language;
}

const Workflows: React.FC<WorkflowsProps> = ({ language }) => {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Search State
  const [search, setSearch] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentWorkflow, setCurrentWorkflow] = useState<Partial<Workflow>>({});
  const [jsonError, setJsonError] = useState<string | null>(null);
  
  // Templates for dropdown
  const [templates, setTemplates] = useState<any[]>([]);

  const t = translations[language].workflows;

  useEffect(() => {
    loadWorkflows();
    loadTemplates();
  }, []);
  
  const loadTemplates = async () => {
    try {
      const data = await api.getTemplates();
      setTemplates(data);
    } catch (e) {
      console.error('Failed to load templates:', e);
    }
  };

  const loadWorkflows = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getWorkflows();
      setWorkflows(data);
    } catch (e: any) {
      console.error(e);
      setError(e.message || 'Failed to load workflows');
    } finally {
      setLoading(false);
    }
  };

  const toggleWorkflow = async (workflow: Workflow) => {
    // Optimistic update
    const newValue = !workflow.isActive;
    setWorkflows(prev => prev.map(w => w.id === workflow.id ? { ...w, isActive: newValue } : w));
    
    try {
      await api.updateWorkflow(workflow.id, { isActive: newValue });
    } catch (e) {
      // Revert on fail
      setWorkflows(prev => prev.map(w => w.id === workflow.id ? { ...w, isActive: !newValue } : w));
      console.error('Failed to update workflow');
    }
  };

  const handleCreate = () => {
    setCurrentWorkflow({
      isActive: true,
      triggerType: 'scheduled',
      triggerEvent: '',
      configJson: '{\n  "delay": "5m"\n}'
    });
    setJsonError(null);
    setIsModalOpen(true);
  };

  const handleEdit = (workflow: Workflow) => {
    setCurrentWorkflow(workflow);
    setJsonError(null);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    // Simple Validation
    if (!currentWorkflow.name || !currentWorkflow.key) {
      alert("Name and Key are required");
      return;
    }

    // JSON Validation
    try {
      if (currentWorkflow.configJson) {
        JSON.parse(currentWorkflow.configJson);
      }
    } catch (e) {
      setJsonError("Invalid JSON format");
      return;
    }

    try {
      if (currentWorkflow.id) {
        // Update
        const updated = await api.updateWorkflow(currentWorkflow.id, currentWorkflow);
        setWorkflows(prev => prev.map(w => w.id === updated.id ? updated : w));
      } else {
        // Create
        const created = await api.createWorkflow(currentWorkflow as Workflow);
        setWorkflows(prev => [...prev, created]);
      }
      setIsModalOpen(false);
    } catch (e) {
      console.error(e);
      alert('Failed to save workflow. Ensure the Key is unique.');
    }
  };

  const filteredWorkflows = workflows.filter(w => {
    if (!w) return false;
    const name = w.name || '';
    const key = w.key || '';
    const searchLower = search.toLowerCase();
    return name.toLowerCase().includes(searchLower) || key.toLowerCase().includes(searchLower);
  });

  if (loading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="animate-spin mb-4" size={32} />
        <p className="font-medium">Loading workflows...</p>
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
          onClick={loadWorkflows}
          className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-2"
        >
          <RotateCw size={16} /> Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{t.title}</h1>
          <p className="text-slate-500 mt-2 text-lg">{t.subtitle}</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative group">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
             <input 
              type="text" 
              placeholder={t.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-full sm:w-64 text-slate-900 placeholder:text-slate-400 shadow-sm transition-all"
             />
           </div>
          <button 
            onClick={handleCreate}
            className="px-6 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 font-semibold transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Plus size={20} /> {t.newWorkflow}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredWorkflows.map((workflow) => (
          <div 
            key={workflow.id} 
            className={`
              bg-white rounded-2xl border transition-all duration-300 group
              ${workflow.isActive 
                ? 'border-slate-200 shadow-sm hover:shadow-md hover:border-emerald-200' 
                : 'border-slate-100 shadow-none opacity-80'}
            `}
          >
            {/* Card Header */}
            <div className="p-6 flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className={`p-2 rounded-lg ${workflow.isActive ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                    <Clock size={18} />
                  </div>
                  <h3 className="font-bold text-lg text-slate-900">{workflow.name}</h3>
                </div>
                <code className="text-xs text-slate-500 bg-slate-50 px-2 py-1 rounded border border-slate-200 inline-block">
                  {workflow.key}
                </code>
              </div>
              
              <button 
                onClick={() => toggleWorkflow(workflow)}
                className={`
                  relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2
                  ${workflow.isActive ? 'bg-emerald-500' : 'bg-slate-200'}
                `}
                title={workflow.isActive ? 'Deactivate' : 'Activate'}
              >
                <span className="sr-only">Toggle workflow</span>
                <span
                  aria-hidden="true"
                  className={`
                    pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
                    ${workflow.isActive ? 'translate-x-5' : 'translate-x-0'}
                  `}
                />
              </button>
            </div>

            {/* Card Body */}
            <div className="px-6 pb-6 pt-0 space-y-4">
              <p className="text-sm text-slate-600 h-10 line-clamp-2 leading-relaxed">
                {workflow.description}
              </p>
              
              <div className="flex items-center gap-2 pt-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                  {t.trigger}: {workflow.triggerEvent || 'N/A'}
                </span>
              </div>
            </div>

            {/* Card Footer */}
            <div className="px-6 py-4 border-t border-slate-100 flex justify-end bg-slate-50/50 rounded-b-2xl">
              <button 
                onClick={() => handleEdit(workflow)}
                className="text-sm font-semibold text-slate-600 hover:text-emerald-600 flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-white hover:shadow-sm transition-all"
              >
                <Edit size={16} /> {t.configure}
              </button>
            </div>
          </div>
        ))}

        {filteredWorkflows.length === 0 && (
            <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-slate-200 border-dashed">
                <p className="text-slate-400 font-medium">{t.empty}</p>
            </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                {currentWorkflow.id ? <Edit size={20} className="text-emerald-600" /> : <Plus size={20} className="text-emerald-600" />}
                {currentWorkflow.id ? t.modal.editTitle : t.modal.newTitle}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            
            {/* Modal Body - Scrollable */}
            <div className="p-6 space-y-6 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">{t.modal.nameLabel}</label>
                  <input 
                    type="text" 
                    value={currentWorkflow.name || ''}
                    onChange={e => setCurrentWorkflow({...currentWorkflow, name: e.target.value})}
                    placeholder="e.g. Abandoned Cart Flow"
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-slate-900 placeholder:text-slate-400 transition-all shadow-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">{t.modal.keyLabel}</label>
                  <input 
                    type="text" 
                    value={currentWorkflow.key || ''}
                    onChange={e => setCurrentWorkflow({...currentWorkflow, key: e.target.value})}
                    placeholder="e.g. abandoned_cart_v1"
                    disabled={!!currentWorkflow.id}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none font-mono text-sm disabled:bg-slate-50 disabled:text-slate-500 transition-all shadow-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">{t.modal.descriptionLabel}</label>
                <textarea 
                  value={currentWorkflow.description || ''}
                  onChange={e => setCurrentWorkflow({...currentWorkflow, description: e.target.value})}
                  rows={2}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none resize-none text-slate-900 placeholder:text-slate-400 transition-all shadow-sm"
                  placeholder="Describe what this workflow does..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="space-y-2">
                   <label className="block text-sm font-semibold text-slate-700">{t.modal.triggerTypeLabel}</label>
                   <div className="relative">
                     <select 
                      value={currentWorkflow.triggerType || 'scheduled'}
                      onChange={e => setCurrentWorkflow({...currentWorkflow, triggerType: e.target.value as 'scheduled'})}
                      className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-slate-900 appearance-none shadow-sm cursor-pointer"
                      disabled
                     >
                       <option value="scheduled">Scheduled (Lifecycle Campaign)</option>
                     </select>
                     <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                       <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                     </div>
                   </div>
                </div>
                <div className="space-y-2">
                   <label className="block text-sm font-semibold text-slate-700">{t.modal.triggerEventLabel}</label>
                   <input 
                    type="text" 
                    value={currentWorkflow.triggerEvent || ''}
                    onChange={e => setCurrentWorkflow({...currentWorkflow, triggerEvent: e.target.value})}
                    placeholder="e.g. day_3, day_7, day_15, day_30"
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none font-mono text-sm text-slate-900 placeholder:text-slate-400 shadow-sm"
                   />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">Template</label>
                <div className="relative">
                  <select 
                    value={currentWorkflow.templateKey || ''}
                    onChange={e => setCurrentWorkflow({...currentWorkflow, templateKey: e.target.value})}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-slate-900 appearance-none shadow-sm cursor-pointer"
                  >
                    <option value="">-- Select Template --</option>
                    {templates.map(template => (
                      <option key={template.id} value={template.key}>
                        {template.name} ({template.key})
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
                {currentWorkflow.templateKey && (
                  <p className="text-xs text-slate-500 mt-1">
                    Selected: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">{currentWorkflow.templateKey}</code>
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                   <label className="block text-sm font-semibold text-slate-700">{t.modal.configLabel}</label>
                   {jsonError && (
                     <span className="text-xs text-red-600 font-medium flex items-center gap-1 bg-red-50 px-2 py-1 rounded">
                       <AlertTriangle size={12} /> {jsonError}
                     </span>
                   )}
                </div>
                <div className="relative rounded-lg overflow-hidden border border-slate-300 shadow-inner">
                  <textarea 
                    value={currentWorkflow.configJson || ''}
                    onChange={e => {
                        setCurrentWorkflow({...currentWorkflow, configJson: e.target.value});
                        setJsonError(null);
                    }}
                    rows={8}
                    className={`w-full px-4 py-3 bg-slate-900 text-emerald-400 font-mono text-sm focus:ring-2 outline-none resize-y ${jsonError ? 'ring-2 ring-red-500' : 'focus:ring-emerald-500'}`}
                    placeholder="{}"
                    spellCheck={false}
                  />
                  <div className="absolute top-2 right-2 px-2 py-1 bg-slate-800 text-slate-400 text-[10px] rounded uppercase font-bold tracking-wider">JSON</div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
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

export default Workflows;
