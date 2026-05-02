
import React, { useState, useEffect } from 'react';
import { Save, Key, Globe, Lock, Phone, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { translations, Language } from '../utils/translations';

interface SettingsProps {
  language: Language;
}

const Settings: React.FC<SettingsProps> = ({ language }) => {
  const [formData, setFormData] = useState({
    smsProviderUrl: process.env.SMS_PROVIDER_URL || '',
    smsApiKey: process.env.SMS_API_KEY || '',
  });
  const [saved, setSaved] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [testStatus, setTestStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const t = translations[language].settings;

  useEffect(() => {
    // Load settings from environment (read-only display)
    // Note: Actual values should be in .env file
    setFormData({
      smsProviderUrl: process.env.SMS_PROVIDER_URL || '',
      smsApiKey: process.env.SMS_API_KEY ? '••••••••••••' : '', // Mask API key
    });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Settings are read-only - values come from .env
    // This is just for display purposes
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setSaved(false);
  };

  const handleSave = () => {
    // Note: Settings should be configured in .env file, not through UI
    // This is just for display/testing purposes
    alert('Settings should be configured in the .env file. SMS_PROVIDER_URL and SMS_API_KEY environment variables.');
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleSendTest = async () => {
    if (!testPhone) return;
    setTestStatus('sending');
    try {
      await api.sendTestSms(testPhone, "This is a test message from Bayt Alhekma Dashboard.");
      setTestStatus('success');
    } catch (e) {
      setTestStatus('error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-10">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{t.title}</h1>
        <p className="text-slate-500 mt-2 text-lg">{t.subtitle}</p>
      </div>

      {/* SMS Provider Settings */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
              <Phone size={20} />
            </div>
            {t.smsProvider.title}
          </h2>
          <p className="text-sm text-slate-500 mt-1 ml-11">
            Configure these settings in your <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">.env</code> file
          </p>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">{t.smsProvider.urlLabel}</label>
            <div className="relative group">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
              <input 
                type="text" 
                name="smsProviderUrl"
                value={formData.smsProviderUrl}
                onChange={handleChange}
                readOnly
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg outline-none text-slate-600 placeholder:text-slate-400 transition-all shadow-sm cursor-not-allowed"
                placeholder="Set SMS_PROVIDER_URL in .env"
              />
            </div>
            <p className="text-xs text-slate-500">Set <code className="bg-slate-100 px-1 py-0.5 rounded">SMS_PROVIDER_URL</code> in your .env file</p>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">{t.smsProvider.apiKeyLabel}</label>
            <div className="relative group">
              <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
              <input 
                type="password" 
                name="smsApiKey"
                value={formData.smsApiKey}
                onChange={handleChange}
                readOnly
                placeholder="Set SMS_API_KEY in .env"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg outline-none text-slate-600 placeholder:text-slate-400 font-mono text-sm transition-all shadow-sm cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-slate-500">Set <code className="bg-slate-100 px-1 py-0.5 rounded">SMS_API_KEY</code> in your .env file</p>
          </div>
        </div>

        {/* Test SMS Section */}
        <div className="px-6 py-5 border-t border-slate-100 bg-slate-50/50">
          <label className="block text-sm font-medium text-slate-700 mb-3">{t.test.title}</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input 
              type="text" 
              placeholder="+216 00 000 000"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-slate-900 placeholder:text-slate-400 transition-all shadow-sm"
            />
            <button 
              onClick={handleSendTest}
              disabled={testStatus === 'sending' || !testPhone}
              className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 hover:text-slate-900 hover:border-slate-400 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-sm"
            >
              {testStatus === 'sending' ? <span className="animate-spin">⌛</span> : <Send size={16} />}
              {t.test.button}
            </button>
          </div>
          {testStatus === 'success' && (
            <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-sm text-emerald-700 animate-in fade-in">
              <CheckCircle2 size={16} /> {t.test.success}
            </div>
          )}
          {testStatus === 'error' && (
            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700 animate-in fade-in">
              <AlertCircle size={16} /> {t.test.error}
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default Settings;
