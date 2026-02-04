import { Injectable } from '@nestjs/common';
import { SupabaseService } from './supabase.service';

@Injectable()
export class AppService {
  constructor(private readonly supabaseService: SupabaseService) {}

  // src/app.service.ts
  async testConnection() {
    const client = this.supabaseService.getClient();
    
    // Forzamos el esquema cerlum explícitamente solo para esta prueba de diagnóstico
    const { data, error } = await client
      .schema('cerlum') 
      .from('role')
      .select('*');
      
    if (error) {
      console.error('Error detallado:', error);
      return { status: 'Error', message: error.message, hint: error.hint };
    }
    
    return { status: 'Conectado a Cerlum DB', roles: data };
  }
}