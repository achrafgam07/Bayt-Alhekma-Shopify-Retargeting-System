export enum CustomerLanguage {
  AR = 'ar',
  FR = 'fr',
  MIXED = 'mixed',
}

export enum OrderStatus {
  PENDING_CONFIRMATION = 'pending_confirmation',
  CONFIRMED = 'confirmed',
  NEEDS_CALL = 'needs_call',
  CANCELLED = 'cancelled',
  DELIVERED = 'delivered',
}

export interface Customer {
  id: string;
  phone: string;
  name: string;
  languagePreference: CustomerLanguage;
  ordersCount: number;
  lastOrderDate: string; // ISO Date
  marketingOptOut: boolean;
  vipThankYouSentAt?: string; // ISO Date
  orders?: Order[];
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  phone: string;
  total: number;
  status: OrderStatus;
  confirmationSmsSent: boolean;
  confirmedAt?: string; // ISO Date
  confirmationDeadline?: string;
  createdAt: string;
}

export interface Workflow {
  id: string;
  key: string;
  name: string;
  description: string;
  triggerType: 'scheduled';
  triggerEvent?: string;
  isActive: boolean;
  templateKey?: string;
  configJson: string;
}

export interface Template {
  id: string;
  key: string;
  name: string;
  language: 'ar' | 'fr' | 'en';
  body: string;
  send_time?: string; // Time in HH:MM format (e.g., "09:00")
}

export interface SmsLog {
  id: string;
  toPhone: string;
  workflowName: string;
  templateKey: string;
  status: 'sent' | 'failed';
  createdAt: string;
  error?: string;
}