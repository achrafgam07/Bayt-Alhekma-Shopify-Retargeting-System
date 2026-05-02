
import React, { useState } from 'react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Workflows from './pages/Workflows';
import Templates from './pages/Templates';
import Customers from './pages/Customers';
import SmsLogs from './pages/SmsLogs';
import Settings from './pages/Settings';
import { Language } from './utils/translations';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [customerFilter, setCustomerFilter] = useState<'all'>('all');
  const [language, setLanguage] = useState<Language>('fr'); // French as default

  const handleViewCallList = () => {
    setCustomerFilter('all');
    setActiveTab('customers');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard onViewCallList={handleViewCallList} language={language} />;
      case 'workflows':
        return <Workflows language={language} />;
      case 'templates':
        return <Templates language={language} />;
      case 'customers':
        return <Customers filter={customerFilter} setFilter={setCustomerFilter} language={language} />;
      case 'logs':
        return <SmsLogs language={language} />;
      case 'settings':
        return <Settings language={language} />;
      default:
        return <Dashboard onViewCallList={handleViewCallList} language={language} />;
    }
  };

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab}
      language={language}
      setLanguage={setLanguage}
    >
      {renderContent()}
    </Layout>
  );
}

export default App;
