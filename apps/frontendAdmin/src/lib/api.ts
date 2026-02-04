import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// --- Types (aligned with backend DTOs/entities) ---

export interface LoginUser {
  id: string;
  email: string;
  role: string;
}

export interface AuthLoginResponse {
  access_token: string;
  user: LoginUser;
}

export interface RegisterStaffDto {
  email: string;
  password: string;
  role_name: 'admin' | 'technician' | 'supervisor' | 'customer';
}

export interface CustomerProfile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone?: string;
  document_type?: string;
  document_number?: string;
  billing_document_type?: string;
  uisp_client_id?: string;
}

export interface CreateCustomerDto {
  user_id: string;
  full_name: string;
  email: string;
  document_type?: string;
  document_number?: string;
  phone?: string;
  billing_document_type?: string;
  uisp_client_id?: string;
}

export interface UpdateCustomerDto {
  full_name?: string;
  email?: string;
  document_type?: string;
  document_number?: string;
  phone?: string;
  billing_document_type?: string;
  uisp_client_id?: string;
}

export interface PlanDto {
  id: string;
  name: string;
  price: number;
  download_speed: number;
  upload_speed: number;
}

export interface CreatePlanDto {
  name: string;
  price: number;
  download_speed: number;
  upload_speed: number;
}

export interface UpdatePlanDto {
  name?: string;
  price?: number;
  download_speed?: number;
  upload_speed?: number;
}

export interface ServiceDto {
  id: string;
  customer_id: string;
  plan_id: string;
  address_text: string;
  billing_day: number;
  monthly_amount: number;
  status: string;
  sync_status: 'synced' | 'pending' | 'error';
  last_uisp_sync?: string;
  latitude?: number;
  longitude?: number;
  unms_device_id?: string;
  uisp_service_id?: string;
  plan?: PlanDto;
  customer?: { id: string; full_name: string; user_id?: string };
}

export interface CreateServiceDto {
  customer_id: string;
  plan_id: string;
  address_text: string;
  status: string;
  billing_day: number;
  monthly_amount: number;
  latitude?: number;
  longitude?: number;
  unms_device_id?: string;
  uisp_service_id?: string;
}

export interface UpdateServiceDto {
  address_text?: string;
  status?: string;
  billing_day?: number;
  monthly_amount?: number;
  latitude?: number;
  longitude?: number;
  unms_device_id?: string;
  uisp_service_id?: string;
}

export interface InvoiceDto {
  id: string;
  service_id: string;
  period: string;
  total: number;
  status: 'pending' | 'paid' | 'invoiced';
  due_date: string;
  payment_link?: string;
  notification_count?: number;
  last_notification_date?: string;
  created_at?: string;
  service?: { id: string; address_text?: string; customer?: { full_name?: string; phone?: string } };
}

export interface CreateInvoiceDto {
  service_id: string;
  period: string;
  total: number;
  status: string;
  due_date: string;
  payment_link?: string;
  notification_count?: number;
  last_notification_date?: string;
}

export interface UpdateInvoiceDto {
  total?: number;
  status?: string;
  due_date?: string;
  payment_link?: string;
  notification_count?: number;
  last_notification_date?: string;
}

// --- Axios instance with interceptor ---

const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 || status === 403) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// --- API modules ---

export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    axiosInstance.post<AuthLoginResponse>('/auth/login', credentials),
  registerStaff: (data: RegisterStaffDto) =>
    axiosInstance.post<{ message: string; user_id: string }>('/auth/register', data),
};

export const customersApi = {
  list: () => axiosInstance.get<CustomerProfile[]>('/customers'),
  getOne: (id: string) => axiosInstance.get<CustomerProfile>(`/customers/${id}`),
  create: (data: CreateCustomerDto) => axiosInstance.post<CustomerProfile>('/customers', data),
  update: (id: string, data: UpdateCustomerDto) => axiosInstance.patch<CustomerProfile>(`/customers/${id}`, data),
  remove: (id: string) => axiosInstance.delete(`/customers/${id}`),
  activateUisp: (id: string) => axiosInstance.post(`/customers/${id}/activate-uisp`),
};

export const plansApi = {
  list: () => axiosInstance.get<PlanDto[]>('/plans'),
  getOne: (id: string) => axiosInstance.get<PlanDto>(`/plans/${id}`),
  create: (data: CreatePlanDto) => axiosInstance.post<PlanDto>('/plans', data),
  update: (id: string, data: UpdatePlanDto) => axiosInstance.patch<PlanDto>(`/plans/${id}`, data),
  remove: (id: string) => axiosInstance.delete(`/plans/${id}`),
};

export const servicesApi = {
  list: () => axiosInstance.get<ServiceDto[]>('/services'),
  getOne: (id: string) => axiosInstance.get<ServiceDto>(`/services/${id}`),
  create: (data: CreateServiceDto) => axiosInstance.post<ServiceDto>('/services', data),
  update: (id: string, data: UpdateServiceDto) => axiosInstance.patch<ServiceDto>(`/services/${id}`, data),
  remove: (id: string) => axiosInstance.delete(`/services/${id}`),
};

export const invoicesApi = {
  list: () => axiosInstance.get<InvoiceDto[]>('/invoices'),
  getOne: (id: string) => axiosInstance.get<InvoiceDto>(`/invoices/${id}`),
  create: (data: CreateInvoiceDto) => axiosInstance.post<InvoiceDto>('/invoices', data),
  generateMonthly: (period: string) => axiosInstance.post(`/invoices/generate-monthly?period=${encodeURIComponent(period)}`),
  update: (id: string, data: UpdateInvoiceDto) => axiosInstance.patch<InvoiceDto>(`/invoices/${id}`, data),
  remove: (id: string) => axiosInstance.delete(`/invoices/${id}`),
  sendWhatsApp: (id: string) => axiosInstance.post(`/invoices/${id}/send-whatsapp`),
};
