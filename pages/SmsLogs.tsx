
import React, { useState, useEffect } from 'react';
import { Check, XCircle, Loader2, Filter, RotateCw, CheckSquare, Square, AlertTriangle, Workflow as WorkflowIcon } from 'lucide-react';
import { api } from '../services/api';
import { SmsLog } from '../types';
import { translations, Language } from '../utils/translations';

interface SmsLogsProps {
  language: Language;
}

const SmsLogs: React.FC<SmsLogsProps> = ({ language }) => {
  const [logs, setLogs] = useState<SmsLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  
  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkResending, setIsBulkResending] = useState(false);
  
  // Logic Keys for filtering
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterWorkflow, setFilterWorkflow] = useState<string>('all');
  
  // Confirmation Modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const t = translations[language].smsLogs;

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getSmsLogs();
      setLogs(data);
    } catch (e: any) {
      console.error(e);
      setError(e.message || 'Failed to load logs');
    } finally {
      setLoading(false);
    }
  };

  const uniqueWorkflows = Array.from(new Set(logs.map(log => log.workflowName))).sort();

  const filteredLogs = logs.filter(log => {
    if (filterStatus === 'sent' && log.status !== 'sent') return false;
    if (filterStatus === 'failed' && log.status !== 'failed') return false;
    
    if (filterWorkflow !== 'all' && log.workflowName !== filterWorkflow) return false;
    
    return true;
  });

  const handleResend = async (id: string) => {
    setResendingId(id);
    try {
      await api.resendSms(id);
      // Optimistic update
      setLogs(prev => prev.map(l => l.id === id ? { ...l, status: 'sent', error: undefined } : l));
    } catch (e) {
      console.error('Failed to resend', e);
      alert('Failed to resend SMS. Please try again.');
    } finally {
      setResendingId(null);
    }
  };

  const confirmAndResendBulk = async () => {
    setShowConfirmModal(false);
    if (selectedIds.length === 0) return;
    
    setIsBulkResending(true);
    try {
      await api.resendBulkSms(selectedIds);
      // Optimistic update for all selected logs
      setLogs(prev => prev.map(l => selectedIds.includes(l.id) ? { ...l, status: 'sent', error: undefined } : l));
      setSelectedIds([]);
    } catch (e) {
      console.error('Failed bulk resend', e);
      alert('Failed to resend selected messages.');
    } finally {
      setIsBulkResending(false);
    }
  };

  // Selection Logic
  const failedLogs = filteredLogs.filter(l => l.status === 'failed');
  const allFailedSelected = failedLogs.length > 0 && failedLogs.every(l => selectedIds.includes(l.id));

  const toggleSelectAll = () => {
    if (allFailedSelected) {
      // Deselect all visible failed logs
      const idsToDeselect = failedLogs.map(l => l.id);
      setSelectedIds(prev => prev.filter(id => !idsToDeselect.includes(id)));
    } else {
      // Select all visible failed logs
      const newIds = failedLogs.map(l => l.id);
      // Merge with existing selection to avoid duplicates
      setSelectedIds(prev => Array.from(new Set([...prev, ...newIds])));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  if (loading) {
    return (
     <div className="h-96 flex flex-col items-center justify-center text-slate-400">
       <Loader2 className="animate-spin mb-4" size={32} />
       <p className="font-medium">Loading logs...</p>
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
          onClick={loadLogs}
          className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-2"
        >
          <RotateCw size={16} /> Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-h-[50px]">
        {selectedIds.length > 0 ? (
          <div className="flex-1 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
             <div className="flex items-center gap-3">
               <span className="bg-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded text-sm">{selectedIds.length}</span>
               <span className="text-emerald-900 font-medium text-sm">{t.failedSelected}</span>
             </div>
             <div className="flex items-center gap-2">
                <button 
                  onClick={() => setSelectedIds([])}
                  className="text-sm text-slate-500 hover:text-slate-700 font-medium px-3 py-1.5"
                >
                  {t.cancel}
                </button>
                <button 
                  onClick={() => setShowConfirmModal(true)}
                  disabled={isBulkResending}
                  className="bg-emerald-600 text-white text-sm font-semibold px-4 py-1.5 rounded-lg shadow-sm hover:bg-emerald-700 flex items-center gap-2 transition-all disabled:opacity-70"
                >
                  {isBulkResending ? <Loader2 size={16} className="animate-spin" /> : <RotateCw size={16} />}
                  {t.resendAll}
                </button>
             </div>
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{t.title}</h1>
              <p className="text-slate-500 mt-2 text-lg">{t.subtitle}</p>
            </div>
            <div className="flex gap-2">
               {/* Workflow Filter */}
               <div className="relative">
                 <WorkflowIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                 <select 
                   value={filterWorkflow}
                   onChange={(e) => setFilterWorkflow(e.target.value)}
                   className="bg-white border border-slate-300 text-slate-700 font-medium text-sm rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 block pl-10 pr-8 py-2.5 shadow-sm outline-none cursor-pointer hover:bg-slate-50 transition-colors appearance-none"
                 >
                   <option value="all">{t.filterWorkflow}</option>
                   {uniqueWorkflows.map(wf => (
                     <option key={wf} value={wf}>{wf}</option>
                   ))}
                 </select>
                 <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                   <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                 </div>
               </div>

               {/* Status Filter */}
               <div className="relative">
                 <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                 <select 
                   value={filterStatus}
                   onChange={(e) => setFilterStatus(e.target.value)}
                   className="bg-white border border-slate-300 text-slate-700 font-medium text-sm rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 block pl-10 pr-8 py-2.5 shadow-sm outline-none cursor-pointer hover:bg-slate-50 transition-colors appearance-none"
                 >
                   <option value="all">{t.filterStatus.all}</option>
                   <option value="sent">{t.filterStatus.sent}</option>
                   <option value="failed">{t.filterStatus.failed}</option>
                 </select>
                 <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                   <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                 </div>
               </div>
            </div>
          </>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4 w-12">
                   <button 
                     onClick={toggleSelectAll}
                     disabled={failedLogs.length === 0}
                     className="text-slate-400 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                   >
                     {allFailedSelected && failedLogs.length > 0 ? <CheckSquare size={18} className="text-emerald-600" /> : <Square size={18} />}
                   </button>
                </th>
                <th className="px-6 py-4">{t.table.time}</th>
                <th className="px-6 py-4">{t.table.to}</th>
                <th className="px-6 py-4">{t.table.workflow}</th>
                <th className="px-6 py-4">{t.table.template}</th>
                <th className="px-6 py-4">{t.table.status}</th>
                <th className="px-6 py-4">{t.table.details}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => {
                const isSelected = selectedIds.includes(log.id);
                const isFailed = log.status === 'failed';
                
                return (
                  <tr key={log.id} className={`transition-colors ${isSelected ? 'bg-emerald-50/30' : 'hover:bg-slate-50/50'}`}>
                    <td className="px-6 py-4">
                      {isFailed ? (
                        <button 
                          onClick={() => toggleSelectRow(log.id)}
                          className="text-slate-400 hover:text-emerald-600 transition-colors"
                        >
                          {isSelected ? <CheckSquare size={18} className="text-emerald-600" /> : <Square size={18} />}
                        </button>
                      ) : (
                        <div className="w-[18px]"></div> // Spacer
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-medium whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-700 whitespace-nowrap">
                      {log.toPhone}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 bg-slate-100 rounded-md text-slate-600 text-xs font-semibold border border-slate-200 whitespace-nowrap">
                        {log.workflowName}
                      </span>
                    </td>
                     <td className="px-6 py-4 text-slate-500">
                      <code className="text-xs bg-white border border-slate-200 px-1.5 py-0.5 rounded whitespace-nowrap">{log.templateKey}</code>
                    </td>
                    <td className="px-6 py-4">
                      {log.status === 'sent' ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full text-xs font-semibold border border-emerald-100">
                          <Check size={12} /> {t.filterStatus.sent}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-red-700 bg-red-50 px-2.5 py-1 rounded-full text-xs font-semibold border border-red-100">
                          <XCircle size={12} /> {t.filterStatus.failed}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-between gap-2">
                         <div className="text-xs max-w-[180px] truncate" title={log.error || ''}>
                            {log.error ? <span className="text-red-500 font-medium">{log.error}</span> : <span className="text-slate-400">-</span>}
                         </div>
                         {log.status === 'failed' && !isSelected && (
                           <button 
                             onClick={() => handleResend(log.id)}
                             disabled={resendingId === log.id}
                             className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all border border-slate-200 shadow-sm bg-white"
                             title="Resend SMS"
                           >
                             {resendingId === log.id ? <Loader2 size={14} className="animate-spin" /> : <RotateCw size={14} />}
                           </button>
                         )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredLogs.length === 0 && (
                  <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                          {t.table.empty}
                      </td>
                  </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setShowConfirmModal(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mb-4 mx-auto text-amber-600">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 text-center mb-2">{t.modal.title}</h3>
            <p className="text-slate-500 text-sm text-center mb-6">
              {t.modal.message} <span className="font-bold text-slate-900">{selectedIds.length}</span> {t.modal.messageSuffix}
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 px-4 py-2.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-colors"
              >
                {t.modal.cancel}
              </button>
              <button 
                onClick={confirmAndResendBulk}
                className="flex-1 px-4 py-2.5 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 shadow-sm transition-colors"
              >
                {t.modal.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmsLogs;
