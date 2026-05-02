
import React, { useEffect, useState } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { TrendingUp, Users, MessageSquare, AlertCircle, ShoppingBag, Loader2, ArrowRight, Clock, CheckCircle2, AlertTriangle, RotateCw } from 'lucide-react';
import { api } from '../services/api';
import { translations, Language } from '../utils/translations';

interface DashboardProps {
  onViewCallList: () => void;
  language: Language;
}

const Dashboard: React.FC<DashboardProps> = ({ onViewCallList, language }) => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const t = translations[language].dashboard;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getStats();
      const logs = await api.getSmsLogs();
      const customers = await api.getCustomers();
      
      console.log('[DASHBOARD] Stats received:', data);
      console.log('[DASHBOARD] Total Revenue:', data.totalRevenue);
      
      // Create a mixed stream of events for the feed
      const activityStream = [
        ...logs.map(l => ({ type: 'sms', date: new Date(l.createdAt), data: l })),
        ...customers.flatMap(c => (c.orders || []).map((o: any) => ({ type: 'order', date: new Date(o.createdAt), data: { ...o, customerName: c.name } })))
      ].sort((a, b) => b.date.getTime() - a.date.getTime())
       .slice(0, 10);

      setStats(data);
      setRecentActivity(activityStream);
    } catch (e: any) {
      console.error(e);
      setError(e.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-slate-400">
        <Loader2 className="animate-spin mr-2" /> Loading dashboard...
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
          onClick={loadData}
          className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-2"
        >
          <RotateCw size={16} /> Retry Connection
        </button>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.title}</h1>
          <p className="text-slate-500 text-sm mt-1">{t.subtitle}</p>
        </div>
        <div className="text-xs font-medium text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          {t.liveUpdates}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title={t.kpi.revenue} 
          value={`${(stats.totalRevenue || 0).toFixed(2)} TND`} 
          icon={ShoppingBag} 
          color="bg-blue-500"
        />
        <StatCard 
          title={t.kpi.smsSent} 
          value={stats.smsSent.toString()} 
          icon={MessageSquare} 
          color="bg-emerald-500"
        />
        <StatCard 
          title={t.kpi.confirmedOrders} 
          value={stats.confirmedOrders.toString()} 
          icon={ShoppingBag} 
          color="bg-indigo-500"
        />
        <StatCard 
          title={t.kpi.totalCustomers} 
          value={stats.totalCustomers.toString()} 
          icon={Users} 
          color="bg-purple-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-slate-900">{t.chart.title}</h3>
            <div className="flex gap-2">
               <div className="flex items-center gap-1.5 text-xs text-slate-500">
                 <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div> {t.chart.sms}
               </div>
               <div className="flex items-center gap-1.5 text-xs text-slate-500">
                 <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div> {t.chart.orders}
               </div>
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12}} 
                  dy={10} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12}} 
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ fontSize: '12px', fontWeight: 600 }}
                  labelStyle={{ color: '#64748b', marginBottom: '8px', fontSize: '11px' }}
                />
                <Line type="monotone" dataKey="sms" stroke="#10b981" strokeWidth={3} dot={false} activeDot={{r: 6, strokeWidth: 0}} />
                <Line type="monotone" dataKey="orders" stroke="#3b82f6" strokeWidth={3} dot={false} activeDot={{r: 6, strokeWidth: 0}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Action Callout */}
        <div className="space-y-6">
          <div className="p-6 rounded-xl border shadow-sm bg-white border-slate-200">
            <div className="flex items-center gap-3 mb-2">
               <CheckCircle2 className="text-emerald-500" size={20} />
               <h3 className="font-bold text-slate-900">
                 {t.action.allClear}
               </h3>
            </div>
            <p className="text-sm text-slate-500">{t.action.noActions}</p>
          </div>
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <h3 className="font-semibold text-slate-900">{t.activity.title}</h3>
          <button className="text-emerald-600 text-sm font-medium hover:underline flex items-center gap-1">
            {t.activity.viewAll} <ArrowRight size={14} />
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {recentActivity.map((item, i) => (
            <div key={i} className="p-4 flex items-start gap-4 hover:bg-slate-50 transition-colors">
              <div className={`mt-1 p-2 rounded-lg ${item.type === 'sms' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'}`}>
                {item.type === 'sms' ? <MessageSquare size={16} /> : <ShoppingBag size={16} />}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <p className="text-sm font-medium text-slate-900">
                    {item.type === 'sms' 
                      ? `${t.activity.smsSentTo} ${item.data.toPhone}` 
                      : `${t.activity.newOrderFrom} ${item.data.customerName || 'Unknown'}`
                    }
                  </p>
                  <span className="text-xs text-slate-400 flex items-center gap-1 whitespace-nowrap">
                    <Clock size={12} />
                    {item.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {item.type === 'sms' 
                    ? `${t.activity.workflow}: ${item.data.workflowName} • ${t.activity.status}: ${item.data.status}`
                    : `${t.activity.amount}: ${item.data.total?.toFixed(2)} TND • ${t.activity.status}: ${item.data.status}`
                  }
                </p>
              </div>
            </div>
          ))}
          {recentActivity.length === 0 && (
            <div className="p-8 text-center text-slate-400 text-sm">{t.activity.empty}</div>
          )}
        </div>
      </div>
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  color: string;
  alert?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color, alert }) => (
  <div className={`p-6 bg-white rounded-xl border shadow-sm flex items-center justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${alert ? 'border-red-200 bg-red-50' : 'border-slate-200'}`}>
    <div>
      <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
      <h3 className={`text-2xl font-bold ${alert ? 'text-red-700' : 'text-slate-900'}`}>{value}</h3>
    </div>
    <div className={`p-3 rounded-lg text-white shadow-sm ${color}`}>
      <Icon size={24} />
    </div>
  </div>
);

export default Dashboard;
