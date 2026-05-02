
import React, { useState, useEffect } from 'react';
import { Search, Phone, ShoppingBag, Calendar, AlertCircle, CheckCircle2, X, MessageSquare, ArrowRight, Loader2, User, Clock, Check, AlertTriangle, RotateCw, CheckSquare, Square, Ban, Unlock, Filter, Download, XCircle, SlidersHorizontal } from 'lucide-react';
import { OrderStatus, Customer, SmsLog } from '../types';
import { api } from '../services/api';
import { translations, Language } from '../utils/translations';

// Extend customer type locally since API returns orders nested
interface CustomerWithOrders extends Customer {
  orders: any[]; // Extended via API
  isOptedOut?: boolean; // Opt-out status
  lifetimeValue?: number; // Customer Lifetime Value
}

interface CustomersProps {
  filter: 'all';
  setFilter: (filter: 'all') => void;
  language: Language;
}

const Customers: React.FC<CustomersProps> = ({ filter, setFilter, language }) => {
  const [customers, setCustomers] = useState<CustomerWithOrders[]>([]);
  const [logs, setLogs] = useState<SmsLog[]>([]); // Store all logs to filter locally
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerWithOrders | null>(null);
  const [customerSmsHistory, setCustomerSmsHistory] = useState<SmsLog[]>([]);
  const [isBlocking, setIsBlocking] = useState(false);
  const [selectedPhones, setSelectedPhones] = useState<Set<string>>(new Set());
  const [isBulkOperating, setIsBulkOperating] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    name: '',
    mobile: '',
    minAmount: '',
    maxAmount: '',
    minOrders: '',
    maxOrders: '',
    dateFrom: '',
    dateTo: '',
    blocked: null as boolean | null,
    productName: '',
    sortBy: 'lastOrderDate',
    sortOrder: 'desc' as 'asc' | 'desc'
  });
  const [debouncedProductName, setDebouncedProductName] = useState('');
  const [debouncedName, setDebouncedName] = useState('');
  const [debouncedMobile, setDebouncedMobile] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const t = translations[language].customers;

  // Debounce product name filter
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedProductName(filters.productName);
    }, 500); // 500ms delay

    return () => clearTimeout(timer);
  }, [filters.productName]);

  // Debounce name filter
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedName(filters.name);
    }, 500); // 500ms delay

    return () => clearTimeout(timer);
  }, [filters.name]);

  // Debounce mobile filter
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMobile(filters.mobile);
    }, 500); // 500ms delay

    return () => clearTimeout(timer);
  }, [filters.mobile]);

  // Load data when filters change (using debounced versions for text inputs)
  useEffect(() => {
    loadData();
  }, [
    filters.search,
    debouncedName, // Use debounced version
    debouncedMobile, // Use debounced version
    filters.minAmount,
    filters.maxAmount,
    filters.minOrders,
    filters.maxOrders,
    filters.dateFrom,
    filters.dateTo,
    filters.blocked,
    debouncedProductName, // Use debounced version
    filters.sortBy,
    filters.sortOrder
  ]);

  useEffect(() => {
    // Load SMS history when customer is selected
    if (selectedCustomer) {
      loadCustomerSmsHistory(selectedCustomer.phone);
    }
  }, [selectedCustomer]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Build filter object
      const filterObj: any = {};
      if (filters.search) filterObj.search = filters.search;
      if (debouncedName) filterObj.name = debouncedName;
      if (debouncedMobile) filterObj.mobile = debouncedMobile;
      if (filters.minAmount) filterObj.minAmount = parseFloat(filters.minAmount);
      if (filters.maxAmount) filterObj.maxAmount = parseFloat(filters.maxAmount);
      if (filters.minOrders) filterObj.minOrders = parseInt(filters.minOrders);
      if (filters.maxOrders) filterObj.maxOrders = parseInt(filters.maxOrders);
      if (filters.dateFrom) filterObj.dateFrom = filters.dateFrom;
      if (filters.dateTo) filterObj.dateTo = filters.dateTo;
      if (filters.blocked !== null) filterObj.blocked = filters.blocked;
      if (debouncedProductName) filterObj.productName = debouncedProductName;
      if (filters.sortBy) filterObj.sortBy = filters.sortBy;
      if (filters.sortOrder) filterObj.sortOrder = filters.sortOrder;
      
      console.log('[CUSTOMERS] 🔍 Sending filters to API:', filterObj);
      if (filterObj.name) {
        console.log('[CUSTOMERS] 🎯 Name filter value:', filterObj.name);
      }
      if (filterObj.mobile) {
        console.log('[CUSTOMERS] 🎯 Mobile filter value:', filterObj.mobile);
      }
      if (filterObj.productName) {
        console.log('[CUSTOMERS] 🎯 Product filter value:', filterObj.productName);
      }
      
      const [customersData, logsData] = await Promise.all([
        api.getCustomers(Object.keys(filterObj).length > 0 ? filterObj : undefined),
        api.getSmsLogs()
      ]);
      console.log('[CUSTOMERS] Received customers data:', customersData);
      console.log(`[CUSTOMERS] 📊 Total customers received: ${customersData.length}`);
      if (filterObj.productName) {
        console.log(`[CUSTOMERS] 🎯 Filtered by product: "${filterObj.productName}"`);
        const customersWithProduct = customersData.filter((c: any) => 
          c.orders && c.orders.some((o: any) => 
            o.productName && o.productName.toLowerCase().includes(filterObj.productName.toLowerCase())
          )
        );
        console.log(`[CUSTOMERS] ✅ Customers with matching product: ${customersWithProduct.length}`);
      }
      customersData.forEach((c: any) => {
        console.log(`[CUSTOMERS] Customer ${c.name}:`, c);
        console.log(`[CUSTOMERS]   Orders array:`, c.orders);
        (c.orders || []).forEach((o: any) => {
          console.log(`[CUSTOMERS]   Order object keys:`, Object.keys(o));
          console.log(`[CUSTOMERS]   Order #${o.order_number}:`, o);
          console.log(`[CUSTOMERS]     - total: ${o.total}`);
          console.log(`[CUSTOMERS]     - price: ${o.price}`);
        });
        const totalValue = (c.orders || []).reduce((sum: number, o: any) => {
          const orderTotal = o.total !== undefined ? Number(o.total) : (o.price !== undefined ? Number(o.price) : 0);
          return sum + orderTotal;
        }, 0);
        console.log(`[CUSTOMERS] Customer ${c.name}: ${c.ordersCount} orders, Total Value: ${totalValue} TND`);
      });
      setCustomers(customersData as any);
      setLogs(logsData);
    } catch (e: any) {
      console.error(e);
      setError(e.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const loadCustomerSmsHistory = async (phone: string) => {
    try {
      const history = await api.getCustomerSmsHistory(phone);
      setCustomerSmsHistory(history);
    } catch (e) {
      console.error('Failed to load SMS history:', e);
      setCustomerSmsHistory([]);
    }
  };

  const handleBlockMarketing = async () => {
    if (!selectedCustomer) return;
    
    if (!confirm(`Are you sure you want to block ${selectedCustomer.name} from receiving marketing SMS? This will remove them from all retargeting campaigns.`)) {
      return;
    }

    setIsBlocking(true);
    try {
      await api.blockCustomer(selectedCustomer.phone);
      // Update customer in list
      setCustomers(prev => prev.map(c => 
        c.phone === selectedCustomer.phone ? { ...c, isOptedOut: true } : c
      ));
      // Update selected customer
      setSelectedCustomer(prev => prev ? { ...prev, isOptedOut: true } : null);
      alert('Customer has been blocked from retargeting campaigns.');
    } catch (e) {
      console.error('Failed to block customer:', e);
      alert('Failed to block customer. Please try again.');
    } finally {
      setIsBlocking(false);
    }
  };

  const handleUnblockMarketing = async () => {
    if (!selectedCustomer) return;
    
    if (!confirm(`Are you sure you want to unblock ${selectedCustomer.name}? They will start receiving marketing SMS again.`)) {
      return;
    }

    setIsBlocking(true);
    try {
      await api.unblockCustomer(selectedCustomer.phone);
      // Update customer in list
      setCustomers(prev => prev.map(c => 
        c.phone === selectedCustomer.phone ? { ...c, isOptedOut: false } : c
      ));
      // Update selected customer
      setSelectedCustomer(prev => prev ? { ...prev, isOptedOut: false } : null);
      alert('Customer has been unblocked and will receive marketing SMS again.');
    } catch (e) {
      console.error('Failed to unblock customer:', e);
      alert('Failed to unblock customer. Please try again.');
    } finally {
      setIsBlocking(false);
    }
  };

  // Process data for display
  // Apply client-side search filter (if not using API filters)
  const filteredCustomers = customers
    .map(c => {
      // Get the latest order (orders are sorted by date DESC from API)
      // Make sure we have orders array and it's not empty
      const hasOrders = c.orders && Array.isArray(c.orders) && c.orders.length > 0;
      const latestOrder = hasOrders ? c.orders[0] : null;
      
      // Ensure status is properly set
      if (latestOrder && !latestOrder.status) {
        latestOrder.status = 'confirmed'; // Default to confirmed for orders from Google Sheets
      }
      
      return {
        ...c,
        latestOrder,
        // Ensure ordersCount is set (default to 0 if no orders)
        ordersCount: c.ordersCount || (hasOrders ? c.orders.length : 0),
        // Ensure name is set
        name: c.name || 'Unknown Customer',
        // Ensure lastOrderDate is set
        lastOrderDate: c.lastOrderDate || (latestOrder?.createdAt || latestOrder?.confirmedAt || null),
      };
    })
    .filter(c => {
      // Client-side search is now handled by API filters
      return true;
    })
    .sort((a, b) => {
      // Sort by last order date (most recent first)
      const dateA = a.lastOrderDate ? new Date(a.lastOrderDate).getTime() : 0;
      const dateB = b.lastOrderDate ? new Date(b.lastOrderDate).getTime() : 0;
      return dateB - dateA;
    });

  // Toggle selection
  const toggleSelection = (phone: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    setSelectedPhones(prev => {
      const next = new Set(prev);
      if (next.has(phone)) {
        next.delete(phone);
      } else {
        next.add(phone);
      }
      return next;
    });
  };

  // Select all / Deselect all
  const toggleSelectAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedPhones.size === filteredCustomers.length && filteredCustomers.length > 0) {
      setSelectedPhones(new Set());
    } else {
      setSelectedPhones(new Set(filteredCustomers.map(c => c.phone)));
    }
  };

  // Bulk block
  const handleBulkBlock = async () => {
    if (selectedPhones.size === 0) return;
    
    if (!confirm(`Are you sure you want to block ${selectedPhones.size} customer(s) from marketing?`)) {
      return;
    }

    setIsBulkOperating(true);
    try {
      const result = await api.bulkBlockCustomers(Array.from(selectedPhones));
      console.log('[CUSTOMERS] Bulk block result:', result);
      
      // Refresh data
      await loadData();
      setSelectedPhones(new Set());
      alert(`Successfully blocked ${result.results.filter((r: any) => r.success).length} customer(s).`);
    } catch (e) {
      console.error('Failed to bulk block customers:', e);
      alert('Failed to block customers. Please try again.');
    } finally {
      setIsBulkOperating(false);
    }
  };

  // Bulk unblock
  const handleBulkUnblock = async () => {
    if (selectedPhones.size === 0) return;
    
    if (!confirm(`Are you sure you want to unblock ${selectedPhones.size} customer(s) from marketing?`)) {
      return;
    }

    setIsBulkOperating(true);
    try {
      const result = await api.bulkUnblockCustomers(Array.from(selectedPhones));
      console.log('[CUSTOMERS] Bulk unblock result:', result);
      
      // Refresh data
      await loadData();
      setSelectedPhones(new Set());
      alert(`Successfully unblocked ${result.results.filter((r: any) => r.success).length} customer(s).`);
    } catch (e) {
      console.error('Failed to bulk unblock customers:', e);
      alert('Failed to unblock customers. Please try again.');
    } finally {
      setIsBulkOperating(false);
    }
  };

  // Export to CSV
  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const filterObj: any = {};
      if (filters.search) filterObj.search = filters.search;
      if (debouncedName) filterObj.name = debouncedName;
      if (debouncedMobile) filterObj.mobile = debouncedMobile;
      if (filters.minAmount) filterObj.minAmount = parseFloat(filters.minAmount);
      if (filters.maxAmount) filterObj.maxAmount = parseFloat(filters.maxAmount);
      if (filters.minOrders) filterObj.minOrders = parseInt(filters.minOrders);
      if (filters.maxOrders) filterObj.maxOrders = parseInt(filters.maxOrders);
      if (filters.dateFrom) filterObj.dateFrom = filters.dateFrom;
      if (filters.dateTo) filterObj.dateTo = filters.dateTo;
      if (filters.blocked !== null) filterObj.blocked = filters.blocked;
      if (debouncedProductName) filterObj.productName = debouncedProductName;
      if (filters.sortBy) filterObj.sortBy = filters.sortBy;
      if (filters.sortOrder) filterObj.sortOrder = filters.sortOrder;
      
      const blob = await api.exportCustomersToCsv(Object.keys(filterObj).length > 0 ? filterObj : undefined);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `customers_export_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Failed to export CSV:', e);
      alert('Failed to export CSV. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Helper to build timeline
  const getCustomerTimeline = (customer: CustomerWithOrders) => {
    const customerLogs = logs.filter(l => l.toPhone === customer.phone).map(l => ({
      type: 'sms',
      date: new Date(l.createdAt),
      data: l
    }));
    const customerOrders = (customer.orders || []).map(o => ({
      type: 'order',
      date: new Date(o.createdAt || o.confirmedAt),
      data: {
        ...o,
        // Ensure products array is available
        products: o.products || (o.productName ? [o.productName] : [])
      }
    }));
    
    return [...customerLogs, ...customerOrders].sort((a, b) => b.date.getTime() - a.date.getTime());
  };

  if (loading) {
    return (
     <div className="h-96 flex flex-col items-center justify-center text-slate-400">
       <Loader2 className="animate-spin mb-4" size={32} />
       <p className="font-medium">Loading customers...</p>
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

  return (
    <div className="space-y-8 relative h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{t.title}</h1>
          <p className="text-slate-500 mt-2 text-lg">{t.subtitle}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Filters & Bulk Actions */}
        <div className="p-4 border-b border-slate-200 flex flex-col gap-4 bg-slate-50/50">
          <div className="flex flex-col sm:flex-row gap-4 justify-between">
            <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              <button 
                onClick={() => setFilter('all')}
                className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${filter === 'all' ? 'bg-white text-slate-900 shadow ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
              >
                {t.filterAll}
              </button>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                  showFilters ? 'bg-emerald-500 text-white shadow' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <SlidersHorizontal size={16} />
                Advanced Filters
              </button>
              <button
                onClick={handleExportCsv}
                disabled={isExporting}
                className="px-5 py-2.5 text-sm font-semibold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                Export Excel
              </button>
            </div>
            
            <div className="relative w-full sm:w-auto group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder={t.searchPlaceholder} 
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-full sm:w-72 text-slate-900 placeholder:text-slate-400 shadow-sm transition-all"
              />
            </div>
          </div>

          {/* Advanced Filters Panel */}
          {showFilters && (
            <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900">Filter Customers</h3>
                <button
                  onClick={() => {
                    setFilters({
                      search: '',
                      name: '',
                      mobile: '',
                      minAmount: '',
                      maxAmount: '',
                      minOrders: '',
                      maxOrders: '',
                      dateFrom: '',
                      dateTo: '',
                      blocked: null,
                      productName: '',
                      sortBy: 'lastOrderDate',
                      sortOrder: 'desc'
                    });
                    setDebouncedProductName('');
                    setDebouncedName('');
                    setDebouncedMobile('');
                  }}
                  className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
                >
                  <XCircle size={14} /> Clear All
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Amount Spent */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Lifetime Value (TND)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.minAmount}
                      onChange={(e) => setFilters(prev => ({ ...prev, minAmount: e.target.value }))}
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.maxAmount}
                      onChange={(e) => setFilters(prev => ({ ...prev, maxAmount: e.target.value }))}
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Number of Orders */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Number of Orders</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.minOrders}
                      onChange={(e) => setFilters(prev => ({ ...prev, minOrders: e.target.value }))}
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.maxOrders}
                      onChange={(e) => setFilters(prev => ({ ...prev, maxOrders: e.target.value }))}
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Date Range */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Order Date Range</label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={filters.dateFrom}
                      onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="date"
                      value={filters.dateTo}
                      onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Blocked Status */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Blocked Status</label>
                  <select
                    value={filters.blocked === null ? 'all' : filters.blocked ? 'blocked' : 'active'}
                    onChange={(e) => {
                      const value = e.target.value === 'all' ? null : e.target.value === 'blocked';
                      setFilters(prev => ({ ...prev, blocked: value }));
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="all">All</option>
                    <option value="active">Active Only</option>
                    <option value="blocked">Blocked Only</option>
                  </select>
                </div>

                {/* Customer Name Filter */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Customer Name</label>
                  <input
                    type="text"
                    placeholder="Filter by customer name..."
                    value={filters.name}
                    onChange={(e) => setFilters(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {filters.name && filters.name !== debouncedName && (
                    <p className="text-xs text-slate-500 mt-1">Searching...</p>
                  )}
                </div>

                {/* Mobile Number Filter */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mobile Number</label>
                  <input
                    type="text"
                    placeholder="Filter by phone number..."
                    value={filters.mobile}
                    onChange={(e) => setFilters(prev => ({ ...prev, mobile: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {filters.mobile && filters.mobile !== debouncedMobile && (
                    <p className="text-xs text-slate-500 mt-1">Searching...</p>
                  )}
                </div>

                {/* Product Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Product Name</label>
                  <input
                    type="text"
                    placeholder="Type to search products (e.g., BAYT, HEKMA, WGOOUL)..."
                    value={filters.productName}
                    onChange={(e) => setFilters(prev => ({ ...prev, productName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {filters.productName && (
                    <p className="text-xs text-slate-500 mt-1">
                      {filters.productName !== debouncedProductName ? 'Searching...' : `Matching products containing: "${debouncedProductName}"`}
                    </p>
                  )}
                </div>

                {/* Sort By */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Sort By</label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="lastOrderDate">Last Order Date</option>
                    <option value="lifetimeValue">Lifetime Value</option>
                    <option value="ordersCount">Number of Orders</option>
                    <option value="name">Customer Name</option>
                  </select>
                </div>

                {/* Sort Order */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Sort Order</label>
                  <select
                    value={filters.sortOrder}
                    onChange={(e) => setFilters(prev => ({ ...prev, sortOrder: e.target.value as 'asc' | 'desc' }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="desc">Descending</option>
                    <option value="asc">Ascending</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Bulk Actions Bar */}
          {selectedPhones.size > 0 && (
            <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-emerald-900">
                  {selectedPhones.size} customer{selectedPhones.size !== 1 ? 's' : ''} selected
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleBulkBlock}
                  disabled={isBulkOperating}
                  className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  {isBulkOperating ? <Loader2 size={16} className="animate-spin" /> : <Ban size={16} />}
                  Block Selected
                </button>
                <button
                  onClick={handleBulkUnblock}
                  disabled={isBulkOperating}
                  className="px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  {isBulkOperating ? <Loader2 size={16} className="animate-spin" /> : <Unlock size={16} />}
                  Unblock Selected
                </button>
                <button
                  onClick={() => setSelectedPhones(new Set())}
                  className="px-4 py-2 bg-slate-200 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-300 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4 w-12">
                  <button
                    onClick={toggleSelectAll}
                    className="p-1 hover:bg-slate-200 rounded transition-colors"
                    title={selectedPhones.size === filteredCustomers.length ? 'Deselect all' : 'Select all'}
                  >
                    {selectedPhones.size === filteredCustomers.length && filteredCustomers.length > 0 ? (
                      <CheckSquare size={18} className="text-emerald-600" />
                    ) : (
                      <Square size={18} className="text-slate-400" />
                    )}
                  </button>
                </th>
                <th className="px-6 py-4">{t.table.customer}</th>
                <th className="px-6 py-4 hidden sm:table-cell">{t.table.orders}</th>
                <th className="px-6 py-4 hidden lg:table-cell">Lifetime Value</th>
                <th className="px-6 py-4">{t.table.status}</th>
                <th className="px-6 py-4 hidden md:table-cell">{t.table.lastActive}</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.map((row) => (
                <tr 
                  key={row.id} 
                  className={`group hover:bg-slate-50 transition-colors cursor-pointer ${
                    selectedCustomer?.id === row.id ? 'bg-emerald-50/50' : ''
                  } ${row.isOptedOut ? 'opacity-75' : ''} ${selectedPhones.has(row.phone) ? 'bg-blue-50' : ''}`}
                  onClick={() => setSelectedCustomer(row)}
                >
                  <td className="px-6 py-4" onClick={(e) => toggleSelection(row.phone, e)}>
                    <button
                      className="p-1 hover:bg-slate-200 rounded transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelection(row.phone);
                      }}
                    >
                      {selectedPhones.has(row.phone) ? (
                        <CheckSquare size={18} className="text-emerald-600" />
                      ) : (
                        <Square size={18} className="text-slate-400" />
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-slate-500 font-bold text-xs group-hover:bg-white group-hover:shadow-sm border transition-all ${
                        row.isOptedOut ? 'bg-red-100 border-red-200' : 'bg-slate-100 border-slate-200'
                      }`}>
                        {row.name ? row.name.charAt(0).toUpperCase() : <User size={16} />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <div className="font-semibold text-slate-900 text-base">{row.name || 'Unknown'}</div>
                          {row.isOptedOut && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-full text-xs font-semibold">
                              <AlertTriangle size={12} /> Blocked
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-500 text-xs mt-0.5">
                          <Phone size={12} /> {row.phone}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 hidden sm:table-cell">
                    <div className="flex items-center gap-2">
                      <div className="bg-slate-100 p-1.5 rounded-md text-slate-500">
                        <ShoppingBag size={16} />
                      </div>
                      <span className="font-semibold text-slate-900">{row.ordersCount}</span>
                      {row.ordersCount >= 2 && (
                        <span className="ml-1 text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold border border-amber-200 uppercase tracking-wide">{t.table.vip}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 hidden lg:table-cell">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-base">
                        {row.lifetimeValue !== undefined ? `${row.lifetimeValue.toFixed(2)} TND` : '0.00 TND'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {row.latestOrder ? (
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shadow-sm
                        ${(row.latestOrder.status === OrderStatus.CONFIRMED || row.latestOrder.status === 'confirmed') ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                          'bg-amber-50 text-amber-700 border-amber-200'
                        }
                      `}>
                        {(row.latestOrder.status === OrderStatus.CONFIRMED || row.latestOrder.status === 'confirmed') && <CheckCircle2 size={14} />}
                        {(row.latestOrder.status === OrderStatus.CONFIRMED || row.latestOrder.status === 'confirmed') 
                          ? 'Confirmed' 
                          : (row.latestOrder.status || 'Unknown').toString().replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic text-xs">No orders</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-500 hidden md:table-cell">
                    <div className="flex items-center gap-1.5 text-xs font-medium bg-slate-50 w-fit px-2 py-1 rounded">
                      <Calendar size={14} />
                      {row.lastOrderDate ? new Date(row.lastOrderDate).toLocaleDateString() : 'Never'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCustomer(row);
                      }}
                      className="text-slate-400 group-hover:text-emerald-600 font-medium text-xs flex items-center justify-end gap-1 transition-colors"
                    >
                      <span className="hidden sm:inline">{t.table.details}</span> <ArrowRight size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredCustomers.length === 0 && customers.length === 0 && !loading && (
            <div className="p-12 text-center text-slate-500 flex flex-col items-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <User size={24} className="text-slate-300" />
              </div>
              <p className="font-medium">No customers found</p>
              <p className="text-sm mt-1 text-slate-400">Orders will appear here once they are synced from Google Sheets.</p>
            </div>
          )}
          {filteredCustomers.length === 0 && customers.length > 0 && (
            <div className="p-12 text-center text-slate-500 flex flex-col items-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <Search size={24} className="text-slate-300" />
              </div>
              <p className="font-medium">{t.table.noResults}</p>
              <p className="text-sm mt-1 text-slate-400">Try adjusting your search query.</p>
            </div>
          )}
        </div>
      </div>

      {/* Customer Detail Drawer Overlay */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setSelectedCustomer(null)}
          />
          
          {/* Drawer - Full width on mobile, 450px on desktop */}
          <div className="relative w-full md:max-w-[480px] bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 border-l border-slate-100">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-start justify-between bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                 <div className="w-12 h-12 rounded-full bg-emerald-100 border-2 border-white shadow-sm flex items-center justify-center text-emerald-600 font-bold text-lg">
                    {selectedCustomer.name ? selectedCustomer.name.charAt(0).toUpperCase() : <User />}
                 </div>
                 <div>
                    <h2 className="text-xl font-bold text-slate-900">{selectedCustomer.name || 'Unknown'}</h2>
                    <p className="text-slate-500 text-sm mt-0.5 flex items-center gap-1.5 font-medium">
                      <Phone size={14} className="text-slate-400" /> {selectedCustomer.phone}
                    </p>
                 </div>
              </div>
              <button 
                onClick={() => setSelectedCustomer(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white hover:shadow-sm rounded-lg transition-all"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
              
               {/* VIP Badge */}
               {selectedCustomer.ordersCount >= 2 && (
                 <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-center gap-3">
                   <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
                     <CheckCircle2 size={20} />
                   </div>
                   <div>
                     <h4 className="font-bold text-amber-900 text-sm">{t.drawer.vipCustomer}</h4>
                     <p className="text-amber-700 text-xs">{t.drawer.vipText}</p>
                   </div>
                 </div>
               )}

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">{t.drawer.totalOrders}</span>
                  <div className="text-3xl font-bold text-slate-900">{selectedCustomer.ordersCount}</div>
                </div>
                 <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">{t.drawer.lifetimeValue}</span>
                  <div className="text-3xl font-bold text-emerald-600">
                    {selectedCustomer.lifetimeValue !== undefined 
                      ? `${selectedCustomer.lifetimeValue.toFixed(2)}` 
                      : (selectedCustomer.orders || []).reduce((acc: number, o: any) => {
                          const orderTotal = o.total !== undefined ? Number(o.total) : (o.price !== undefined ? Number(o.price) : 0);
                          return acc + orderTotal;
                        }, 0).toFixed(2)
                    } <span className="text-sm font-medium text-slate-400">TND</span>
                  </div>
                </div>
              </div>

              {/* Activity Timeline */}
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-2">
                  <Clock size={14} /> {t.drawer.timeline}
                </h3>
                <div className="relative pl-6 border-l-2 border-slate-100 space-y-8">
                  
                  {getCustomerTimeline(selectedCustomer).map((item, idx) => (
                    <div key={idx} className="relative">
                      {/* Timeline Dot */}
                      <div className={`absolute -left-[31px] w-4 h-4 rounded-full border-2 border-white shadow-sm flex items-center justify-center
                        ${item.type === 'order' ? 'bg-blue-500' : 'bg-emerald-500'}
                      `}></div>

                      {/* Content Card */}
                      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow group">
                         <div className="flex justify-between items-start mb-2">
                           <div className="flex items-center gap-2">
                              <span className={`p-1.5 rounded-lg text-xs font-bold ${item.type === 'order' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                {item.type === 'order' ? 'ORDER' : 'SMS'}
                              </span>
                              <span className="text-xs text-slate-400 font-medium">{item.date.toLocaleString()}</span>
                           </div>
                         </div>
                         
                         {item.type === 'order' ? (
                           <>
                             <div className="flex justify-between items-center mt-2">
                               <div className="font-bold text-slate-900 text-lg">
                                 {(item.data.total !== undefined ? Number(item.data.total) : (item.data.price !== undefined ? Number(item.data.price) : 0)).toFixed(2)} TND
                               </div>
                               <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                 #{item.data.orderNumber || item.data.order_number || 'N/A'}
                               </span>
                             </div>
                             {/* Show products if available */}
                             {item.data.products && Array.isArray(item.data.products) && item.data.products.length > 0 && (
                               <div className="mt-2 pt-2 border-t border-slate-100">
                                 <p className="text-xs font-semibold text-slate-500 mb-1.5">Products:</p>
                                 <div className="flex flex-wrap gap-1.5">
                                   {item.data.products.map((product: string, idx: number) => (
                                     <span key={idx} className="inline-flex items-center px-2 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-md border border-blue-200">
                                       {product}
                                     </span>
                                   ))}
                                 </div>
                               </div>
                             )}
                             {/* Show single product if products array not available (backward compatibility) */}
                             {(!item.data.products || !Array.isArray(item.data.products) || item.data.products.length === 0) && item.data.productName && (
                               <div className="mt-2 pt-2 border-t border-slate-100">
                                 <p className="text-xs font-semibold text-slate-500 mb-1.5">Product:</p>
                                 <span className="inline-flex items-center px-2 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-md border border-blue-200">
                                   {item.data.productName}
                                 </span>
                               </div>
                             )}
                             <div className="mt-2 flex items-center gap-2">
                                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full
                                  ${(item.data.status === OrderStatus.CONFIRMED || item.data.status === 'confirmed') ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-600'}
                                `}>
                                  {(item.data.status === OrderStatus.CONFIRMED || item.data.status === 'confirmed') && <CheckCircle2 size={12} />}
                                  {(item.data.status === OrderStatus.CONFIRMED || item.data.status === 'confirmed') 
                                    ? 'CONFIRMED' 
                                    : (item.data.status ? item.data.status.toString().replace(/_/g, ' ').toUpperCase() : 'CONFIRMED')}
                                </span>
                             </div>
                           </>
                         ) : (
                           <>
                             <p className="text-sm font-medium text-slate-900 mb-1">{item.data.workflowName}</p>
                             <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                               <span className="font-mono bg-slate-50 px-1.5 rounded border border-slate-100">{item.data.templateKey}</span>
                             </div>
                             <div className="flex items-center gap-1.5">
                               {item.data.status === 'sent' ? (
                                 <span className="text-emerald-600 text-xs font-bold flex items-center gap-1">
                                   <Check size={12} /> Sent
                                 </span>
                               ) : (
                                 <span className="text-red-600 text-xs font-bold flex items-center gap-1">
                                   <X size={12} /> Failed
                                 </span>
                               )}
                               {item.data.error && <span className="text-xs text-red-400">- {item.data.error}</span>}
                             </div>
                           </>
                         )}
                      </div>
                    </div>
                  ))}

                  {getCustomerTimeline(selectedCustomer).length === 0 && (
                     <p className="text-sm text-slate-400 italic">{t.drawer.noActivity}</p>
                  )}
                </div>
              </div>
            </div>

             {/* Footer Actions */}
             <div className="p-6 border-t border-slate-100 bg-slate-50/50 shrink-0">
               {selectedCustomer.isOptedOut ? (
                 <div className="space-y-3">
                   <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-center">
                     <p className="text-sm font-semibold text-amber-900 mb-1">🚫 Blocked from Marketing</p>
                     <p className="text-xs text-amber-700">This customer has opted out of retargeting campaigns</p>
                   </div>
                   <button 
                     onClick={handleUnblockMarketing}
                     disabled={isBlocking}
                     className="w-full py-3.5 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 text-sm transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                   >
                     {isBlocking ? (
                       <>
                         <Loader2 size={16} className="animate-spin" />
                         Unblocking...
                       </>
                     ) : (
                       <>
                         <CheckCircle2 size={16} />
                         Unblock from Marketing
                       </>
                     )}
                   </button>
                 </div>
               ) : (
                 <button 
                   onClick={handleBlockMarketing}
                   disabled={isBlocking}
                   className="w-full py-3.5 bg-white border border-red-200 text-red-600 font-semibold rounded-xl hover:bg-red-50 hover:border-red-300 text-sm transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                 >
                   {isBlocking ? (
                     <>
                       <Loader2 size={16} className="animate-spin" />
                       Blocking...
                     </>
                   ) : (
                     <>
                       <AlertTriangle size={16} />
                       {t.drawer.blockMarketing}
                     </>
                   )}
                 </button>
               )}
             </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;
