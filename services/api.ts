
import { Workflow, Template, Customer, SmsLog } from '../types';

// Hardcoded backend URL - Render backend
const BACKEND_URL = 'https://bayt-retargett-backend.onrender.com';

const getApiBaseUrl = () => {
  // In development, use localhost
  if (import.meta.env.DEV) {
    return 'http://localhost:3000';
  }
  
  // In production, use Render backend
  return BACKEND_URL;
};

const API_BASE_URL = getApiBaseUrl();
const API_BASE = `${API_BASE_URL}/api`;

/**
 * Standard request wrapper with error handling.
 */
async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, options);
    if (!res.ok) {
      const errorBody = await res.text().catch(() => '');
      throw new Error(`API Error: ${res.statusText} ${errorBody}`);
    }
    return await res.json();
  } catch (error) {
    console.error(`API Request Failed for ${endpoint}:`, error);
    if (error instanceof TypeError && (error.message === 'Failed to fetch' || error.message.includes('NetworkError'))) {
      throw new Error('Backend server is unreachable. Please ensure the server is running on port 3000.');
    }
    throw error;
  }
}

export const api = {
  async getStats() {
    return request<any>('/dashboard-stats');
  },

  async getWorkflows(): Promise<Workflow[]> {
    return request<Workflow[]>('/workflows');
  },

  async createWorkflow(data: Omit<Workflow, 'id'>): Promise<Workflow> {
    return request<Workflow>('/workflows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  },

  async updateWorkflow(id: string, data: Partial<Workflow>): Promise<Workflow> {
    return request<Workflow>(`/workflows/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  async getTemplates(): Promise<Template[]> {
    return request<Template[]>('/templates');
  },

  async createTemplate(data: Omit<Template, 'id'>): Promise<Template> {
    return request<Template>('/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  async updateTemplate(id: string, data: Partial<Template>): Promise<Template> {
    return request<Template>(`/templates/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  async getCustomers(filters?: {
    search?: string;
    minAmount?: number;
    maxAmount?: number;
    minOrders?: number;
    maxOrders?: number;
    dateFrom?: string;
    dateTo?: string;
    blocked?: boolean;
    productName?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<Customer[]> {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.search) params.append('search', filters.search);
      if (filters.minAmount !== undefined) params.append('minAmount', filters.minAmount.toString());
      if (filters.maxAmount !== undefined) params.append('maxAmount', filters.maxAmount.toString());
      if (filters.minOrders !== undefined) params.append('minOrders', filters.minOrders.toString());
      if (filters.maxOrders !== undefined) params.append('maxOrders', filters.maxOrders.toString());
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.blocked !== undefined) params.append('blocked', filters.blocked.toString());
      if (filters.productName) params.append('productName', filters.productName);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
    }
    const queryString = params.toString();
    return request<Customer[]>(`/customers${queryString ? '?' + queryString : ''}`);
  },

  async exportCustomersToCsv(filters?: {
    search?: string;
    minAmount?: number;
    maxAmount?: number;
    minOrders?: number;
    maxOrders?: number;
    dateFrom?: string;
    dateTo?: string;
    blocked?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<Blob> {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.search) params.append('search', filters.search);
      if (filters.minAmount !== undefined) params.append('minAmount', filters.minAmount.toString());
      if (filters.maxAmount !== undefined) params.append('maxAmount', filters.maxAmount.toString());
      if (filters.minOrders !== undefined) params.append('minOrders', filters.minOrders.toString());
      if (filters.maxOrders !== undefined) params.append('maxOrders', filters.maxOrders.toString());
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.blocked !== undefined) params.append('blocked', filters.blocked.toString());
      if (filters.productName) params.append('productName', filters.productName);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
    }
    const queryString = params.toString();
    const response = await fetch(`${API_BASE}/customers/export${queryString ? '?' + queryString : ''}`);
    if (!response.ok) {
      throw new Error(`Export failed: ${response.statusText}`);
    }
    return await response.blob();
  },

  async getSmsLogs(): Promise<SmsLog[]> {
    return request<SmsLog[]>('/sms-logs');
  },

  async sendTestSms(phone: string, message: string): Promise<boolean> {
    try {
      await request('/test-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, message })
      });
      return true;
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  async resendSms(id: string): Promise<boolean> {
    try {
      await request(`/sms-logs/${id}/resend`, {
        method: 'POST'
      });
      return true;
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  async resendBulkSms(ids: string[]): Promise<boolean> {
    try {
      await request('/sms-logs/bulk-resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids })
      });
      return true;
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  async blockCustomer(phone: string): Promise<boolean> {
    try {
      await request('/customers/block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });
      return true;
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  async unblockCustomer(phone: string): Promise<boolean> {
    try {
      await request('/customers/unblock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });
      return true;
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  async getCustomerSmsHistory(phone: string): Promise<SmsLog[]> {
    try {
      return request<SmsLog[]>(`/customers/${encodeURIComponent(phone)}/sms-history`);
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  async bulkBlockCustomers(phones: string[]): Promise<any> {
    try {
      return request('/customers/bulk-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phones })
      });
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  async bulkUnblockCustomers(phones: string[]): Promise<any> {
    try {
      return request('/customers/bulk-unblock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phones })
      });
    } catch (e) {
      console.error(e);
      throw e;
    }
  }
};
