export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  cerlum: {
    Tables: {
      role: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
      }
      plans: {
        Row: {
          id: string
          name: string
          price: number
          download_speed: number
          upload_speed: number
        }
        Insert: {
          id?: string
          name: string
          price: number
          download_speed: number
          upload_speed: number
        }
        Update: {
          id?: string
          name?: string
          price?: number
          download_speed?: number
          upload_speed?: number
        }
      }
      materials: {
        Row: {
          id: string
          name: string
          code: string | null
          unit: string
        }
        Insert: {
          id?: string
          name: string
          code?: string | null
          unit: string
        }
        Update: {
          id?: string
          name?: string
          code?: string | null
          unit?: string
        }
      }
      tools: {
        Row: {
          id: string
          name: string
          code: string
          description: string | null
          status: 'available' | 'borrowed' | 'damaged'
        }
        Insert: {
          id?: string
          name: string
          code: string
          description?: string | null
          status: 'available' | 'borrowed' | 'damaged'
        }
        Update: {
          id?: string
          name?: string
          code?: string
          description?: string | null
          status?: 'available' | 'borrowed' | 'damaged'
        }
      }
      naps: {
        Row: {
          id: string
          name: string
          latitude: number
          longitude: number
          total_ports: number
          zone: string | null
          created_at: string | null
        }
        Insert: {
          id?: string
          name: string
          latitude: number
          longitude: number
          total_ports?: number
          zone?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string
          name?: string
          latitude?: number
          longitude?: number
          total_ports?: number
          zone?: string | null
          created_at?: string | null
        }
      }
      usuarios: {
        Row: {
          id: string
          nombre: string | null
          email: string | null
        }
        Insert: {
          id?: string
          nombre?: string | null
          email?: string | null
        }
        Update: {
          id?: string
          nombre?: string | null
          email?: string | null
        }
      }
      auth_users: {
        Row: {
          id: string
          role_id: string
          status: 'active' | 'inactive' | 'suspended'
          last_sign_in_at: string | null
        }
        Insert: {
          id: string
          role_id: string
          status: 'active' | 'inactive' | 'suspended'
          last_sign_in_at?: string | null
        }
        Update: {
          id?: string
          role_id?: string
          status?: 'active' | 'inactive' | 'suspended'
          last_sign_in_at?: string | null
        }
      }
      customers: {
        Row: {
          id: string
          user_id: string
          document_type: 'DNI' | 'RUC'
          document_number: string
          full_name: string
          phone: string | null
          email: string | null
          billing_document_type: 'BOLETA' | 'FACTURA' | 'PROFORMA'
          created_at: string | null
          uisp_client_id: string | null
        }
        Insert: {
          id?: string
          user_id: string
          document_type: 'DNI' | 'RUC'
          document_number: string
          full_name: string
          phone?: string | null
          email?: string | null
          billing_document_type: 'BOLETA' | 'FACTURA' | 'PROFORMA'
          created_at?: string | null
          uisp_client_id?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          document_type?: 'DNI' | 'RUC'
          document_number?: string
          full_name?: string
          phone?: string | null
          email?: string | null
          billing_document_type?: 'BOLETA' | 'FACTURA' | 'PROFORMA'
          created_at?: string | null
          uisp_client_id?: string | null
        }
      }
      technicians: {
        Row: {
          id: string
          user_id: string
          full_name: string
          phone: string | null
          zone: string | null
          status: 'active' | 'inactive'
        }
        Insert: {
          id?: string
          user_id: string
          full_name: string
          phone?: string | null
          zone?: string | null
          status: 'active' | 'inactive'
        }
        Update: {
          id?: string
          user_id?: string
          full_name?: string
          phone?: string | null
          zone?: string | null
          status?: 'active' | 'inactive'
        }
      }
      services: {
        Row: {
          id: string
          customer_id: string
          plan_id: string | null
          address_text: string
          latitude: number | null
          longitude: number | null
          uisp_service_id: string | null
          status: 'active' | 'suspended'
          billing_day: number | null
          monthly_amount: number
          unms_device_id: string | null
          last_uisp_sync: string | null
          sync_status: 'pending' | 'ok' | 'error'
          sync_attempts: number
        }
        Insert: {
          id?: string
          customer_id: string
          plan_id?: string | null
          address_text: string
          latitude?: number | null
          longitude?: number | null
          uisp_service_id?: string | null
          status: 'active' | 'suspended'
          billing_day?: number | null
          monthly_amount: number
          unms_device_id?: string | null
          last_uisp_sync?: string | null
          sync_status?: 'pending' | 'ok' | 'error'
          sync_attempts?: number
        }
        Update: {
          id?: string
          customer_id?: string
          plan_id?: string | null
          address_text?: string
          latitude?: number | null
          longitude?: number | null
          uisp_service_id?: string | null
          status?: 'active' | 'suspended'
          billing_day?: number | null
          monthly_amount?: number
          unms_device_id?: string | null
          last_uisp_sync?: string | null
          sync_status?: 'pending' | 'ok' | 'error'
          sync_attempts?: number
        }
      }
      nap_ports: {
        Row: {
          id: string
          nap_id: string
          port_number: number
          status: 'free' | 'occupied' | 'damaged'
          connected_service_id: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          nap_id: string
          port_number: number
          status?: 'free' | 'occupied' | 'damaged'
          connected_service_id?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          nap_id?: string
          port_number?: number
          status?: 'free' | 'occupied' | 'damaged'
          connected_service_id?: string | null
          updated_at?: string | null
        }
      }
      tickets: {
        Row: {
          id: string
          type: 'ticket' | 'work_order'
          customer_id: string
          service_id: string | null
          technician_id: string | null
          category: string | null
          priority: 'low' | 'medium' | 'high' | 'urgent' | null
          status: 'open' | 'in_progress' | 'completed' | 'closed'
          subject: string
          description: string | null
          created_at: string | null
          completed_at: string | null
        }
        Insert: {
          id?: string
          type: 'ticket' | 'work_order'
          customer_id: string
          service_id?: string | null
          technician_id?: string | null
          category?: string | null
          priority?: 'low' | 'medium' | 'high' | 'urgent' | null
          status: 'open' | 'in_progress' | 'completed' | 'closed'
          subject: string
          description?: string | null
          created_at?: string | null
          completed_at?: string | null
        }
        Update: {
          id?: string
          type?: 'ticket' | 'work_order'
          customer_id?: string
          service_id?: string | null
          technician_id?: string | null
          category?: string | null
          priority?: 'low' | 'medium' | 'high' | 'urgent' | null
          status?: 'open' | 'in_progress' | 'completed' | 'closed'
          subject?: string
          description?: string | null
          created_at?: string | null
          completed_at?: string | null
        }
      }
      attendances: {
        Row: {
          id: string
          technician_id: string
          zone: string | null
          location: string | null
          check_in: string
          check_out: string | null
        }
        Insert: {
          id?: string
          technician_id: string
          zone?: string | null
          location?: string | null
          check_in: string
          check_out?: string | null
        }
        Update: {
          id?: string
          technician_id?: string
          zone?: string | null
          location?: string | null
          check_in?: string
          check_out?: string | null
        }
      }
      stock_movements: {
        Row: {
          id: string
          material_id: string
          technician_id: string
          ticket_id: string | null
          quantity: number
          movement_type: 'withdrawal' | 'consumption' | 'return'
          created_at: string | null
        }
        Insert: {
          id?: string
          material_id: string
          technician_id: string
          ticket_id?: string | null
          quantity: number
          movement_type: 'withdrawal' | 'consumption' | 'return'
          created_at?: string | null
        }
        Update: {
          id?: string
          material_id?: string
          technician_id?: string
          ticket_id?: string | null
          quantity?: number
          movement_type?: 'withdrawal' | 'consumption' | 'return'
          created_at?: string | null
        }
      }
      tool_loans: {
        Row: {
          id: string
          tool_id: string
          technician_id: string
          loan_date: string | null
          return_date: string | null
          returned: boolean | null
        }
        Insert: {
          id?: string
          tool_id: string
          technician_id: string
          loan_date?: string | null
          return_date?: string | null
          returned?: boolean | null
        }
        Update: {
          id?: string
          tool_id?: string
          technician_id?: string
          loan_date?: string | null
          return_date?: string | null
          returned?: boolean | null
        }
      }
      ticket_executions: {
        Row: {
          id: string
          ticket_id: string
          nap_port_id: string | null
          signal_dbm: number | null
          notes: string | null
          photos_urls: string[] | null
          executed_at: string | null
        }
        Insert: {
          id?: string
          ticket_id: string
          nap_port_id?: string | null
          signal_dbm?: number | null
          notes?: string | null
          photos_urls?: string[] | null
          executed_at?: string | null
        }
        Update: {
          id?: string
          ticket_id?: string
          nap_port_id?: string | null
          signal_dbm?: number | null
          notes?: string | null
          photos_urls?: string[] | null
          executed_at?: string | null
        }
      }
      ticket_messages: {
        Row: {
          id: string
          ticket_id: string
          sender_type: 'customer' | 'staff'
          message: string
          attachment_url: string | null
          created_at: string | null
        }
        Insert: {
          id?: string
          ticket_id: string
          sender_type: 'customer' | 'staff'
          message: string
          attachment_url?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string
          ticket_id?: string
          sender_type?: 'customer' | 'staff'
          message?: string
          attachment_url?: string | null
          created_at?: string | null
        }
      }
      invoices: {
        Row: {
          id: string
          service_id: string
          period: string
          subtotal: number
          igv: number | null
          total: number | null
          status: 'pending' | 'paid' | 'invoiced'
          due_date: string
          payment_link: string | null
          izipay_order_id: string | null
        }
        Insert: {
          id?: string
          service_id: string
          period: string
          subtotal: number
          igv?: number | null
          total?: number | null
          status: 'pending' | 'paid' | 'invoiced'
          due_date: string
          payment_link?: string | null
          izipay_order_id?: string | null
        }
        Update: {
          id?: string
          service_id?: string
          period?: string
          subtotal?: number
          igv?: number | null
          total?: number | null
          status?: 'pending' | 'paid' | 'invoiced'
          due_date?: string
          payment_link?: string | null
          izipay_order_id?: string | null
        }
      }
      payments: {
        Row: {
          id: string
          customer_id: string
          transaction_reference: string | null
          payment_method: 'YAPE' | 'CARD'
          amount_received: number
          payment_date: string | null
          raw_webhook_data: Json | null
        }
        Insert: {
          id?: string
          customer_id: string
          transaction_reference?: string | null
          payment_method: 'YAPE' | 'CARD'
          amount_received: number
          payment_date?: string | null
          raw_webhook_data?: Json | null
        }
        Update: {
          id?: string
          customer_id?: string
          transaction_reference?: string | null
          payment_method?: 'YAPE' | 'CARD'
          amount_received?: number
          payment_date?: string | null
          raw_webhook_data?: Json | null
        }
      }
      payment_allocations: {
        Row: {
          id: string
          payment_id: string
          invoice_id: string
          amount_applied: number
        }
        Insert: {
          id?: string
          payment_id: string
          invoice_id: string
          amount_applied: number
        }
        Update: {
          id?: string
          payment_id?: string
          invoice_id?: string
          amount_applied?: number
        }
      }
      electronic_documents: {
        Row: {
          id: string
          invoice_id: string | null
          payment_id: string | null
          type: 'BOLETA' | 'FACTURA' | 'PROFORMA'
          series: string | null
          number: number | null
          external_id: string | null
          pdf_url: string | null
          sunat_status: string | null
          xml_url: string | null
          emitted_at: string | null
          response_data: Json | null
        }
        Insert: {
          id?: string
          invoice_id?: string | null
          payment_id?: string | null
          type: 'BOLETA' | 'FACTURA' | 'PROFORMA'
          series?: string | null
          number?: number | null
          external_id?: string | null
          pdf_url?: string | null
          sunat_status?: string | null
          xml_url?: string | null
          emitted_at?: string | null
          response_data?: Json | null
        }
        Update: {
          id?: string
          invoice_id?: string | null
          payment_id?: string | null
          type?: 'BOLETA' | 'FACTURA' | 'PROFORMA'
          series?: string | null
          number?: number | null
          external_id?: string | null
          pdf_url?: string | null
          sunat_status?: string | null
          xml_url?: string | null
          emitted_at?: string | null
          response_data?: Json | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
