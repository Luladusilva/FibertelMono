/**
 * Frontend Client API — aligned with NestJS backend (auth, customers, services, invoices, payments, electronic-documents).
 * All endpoints and types match backend DTOs and controller responses.
 */
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private getAuthHeader(): HeadersInit {
    const token = localStorage.getItem('access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { requiresAuth = true, headers = {}, ...restOptions } = options;

    const requestHeaders: HeadersInit = {
      'Content-Type': 'application/json',
      ...headers,
      ...(requiresAuth ? this.getAuthHeader() : {}),
    };

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...restOptions,
      headers: requestHeaders,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Connection error' }));
      throw new Error(error.message || `Error ${response.status}`);
    }

    return response.json();
  }

  get<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  post<T>(endpoint: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  patch<T>(endpoint: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  delete<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }
}

export const api = new ApiClient(API_BASE_URL);

// --- Auth (POST /auth/login, POST /auth/signup-client) ---
export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    api.post<AuthLoginResponse>('/auth/login', credentials, { requiresAuth: false }),
  signup: (data: { full_name: string; email: string; password: string }) =>
    api.post<{ message?: string; user_id?: string }>('/auth/signup-client', data, { requiresAuth: false }),
};

// --- Customers (GET /customers/me, PATCH /customers/:id) — backend UpdateCustomerDto ---
export const customerApi = {
  getMe: () => api.get<CustomerProfile>('/customers/me'),
  update: (id: string, data: UpdateCustomerPayload) => api.patch<CustomerProfile>(`/customers/${id}`, data),
};

// --- Services (GET /services/my-services) — client sees only own services ---
export const servicesApi = {
  getMyServices: () => api.get<Service[]>('/services/my-services'),
};

// --- Invoices (GET /invoices/my-debts) — customer debts only ---
export const invoicesApi = {
  getMyDebts: () => api.get<DebtSummary>('/invoices/my-debts'),
};

// --- Payments (POST /payments/generate-link/:invoiceId) — backend returns { url, token } ---
// GET /payments is admin/technician only; customer gets 403 — handle in UI (empty history).
export const paymentsApi = {
  generateLink: (invoiceId: string) =>
    api.post<PaymentLinkResponse>(`/payments/generate-link/${invoiceId}`),
  getSecurityConfig: (invoiceId: string) =>
    api.post<IzipaySecurityConfig>(`/payments/generate-security-token/${invoiceId}`),
  getHistory: () => api.get<Payment[]>('/payments'),
};

// --- Electronic documents (GET /electronic-documents/invoice/:invoiceId) ---
export const documentsApi = {
  getByInvoice: (invoiceId: string) =>
    api.get<ElectronicDocument[]>(`/electronic-documents/invoice/${invoiceId}`),
};

// --- Types (aligned with backend DTOs and responses) ---

export interface AuthLoginResponse {
  access_token: string;
  user: { id: string; role: string; email: string };
}

/** GET /customers/me — matches backend customer row + UpdateCustomerDto fields */
export interface CustomerProfile {
  id: string;
  user_id?: string;
  full_name: string;
  email: string;
  phone?: string;
  document_type?: string;
  document_number?: string;
  billing_document_type?: string;
}

/** PATCH /customers/:id — backend UpdateCustomerDto (PartialType CreateCustomerDto) */
export type UpdateCustomerPayload = Partial<Pick<CustomerProfile, 'full_name' | 'email' | 'phone' | 'document_type' | 'document_number' | 'billing_document_type'>>;

/** GET /services/my-services — service with plan relation */
export interface Service {
  id: string;
  plan: {
    id: string;
    name: string;
    speed_down: number;
    speed_up: number;
  };
  address_text: string;
  billing_day: number;
  monthly_amount: number;
  sync_status: 'synced' | 'pending' | 'error';
  last_uisp_sync?: string;
  latitude?: number;
  longitude?: number;
  unms_device_id?: string;
  customer?: { id: string; full_name: string };
}

/** GET /invoices/my-debts — backend findByCustomer returns { totalPending, count, items } */
export interface DebtSummary {
  totalPending: number;
  count?: number;
  items: DebtItem[];
}

/** Single debt item — backend invoice row (total, status, due_date); invoice_number may be absent */
export interface DebtItem {
  id: string;
  service_id?: string;
  period: string;
  total: number;
  status: 'pending' | 'paid' | 'invoiced';
  due_date: string;
  created_at?: string;
  invoice_number?: string;
  service_info?: { id: string; address_text?: string; plan?: { name?: string } };
}

/** POST /payments/generate-link/:invoiceId — backend returns url (and optional token) */
export interface PaymentLinkResponse {
  url: string;
  token?: string;
}

export interface IzipaySecurityConfig {
  securityToken: string;
  transactionId: string;
  merchantCode: string;
  orderId: string;
  amount: string;
  currency: string;
  email: string;
}

export interface Payment {
  id: string;
  amount_received: number;
  transaction_reference: string;
  payment_date: string;
  invoice_id: string;
}

export interface ElectronicDocument {
  id: string;
  pdf_url: string;
  xml_url: string;
  document_type: string;
  created_at: string;
}
