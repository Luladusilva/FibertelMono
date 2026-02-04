import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService implements OnModuleInit {
  private supabase: SupabaseClient<any, "cerlum">;
  private readonly logger = new Logger('SupabaseService');

  constructor() {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_KEY;

    if (!url || !key) {
      throw new Error('Faltan las variables SUPABASE_URL o SUPABASE_KEY');
    }

    this.supabase = createClient<any, "cerlum">(url, key, {
      db: { schema: 'cerlum' },
    });
  }

  // Se ejecuta al iniciar el servidor
  async onModuleInit() {
    try {
      // Intentamos una consulta rápida a la tabla role
      const { data, error } = await this.supabase
        .from('role')
        .select('name')
        .limit(1);

      if (error) {
        this.logger.error(`Error de conexión a Cerlum DB: ${error.message}`);
      } else {
        // Este mensaje aparecerá en tu CMD al hacer 'docker-compose up'
        this.logger.log('✅ Conectado exitosamente al esquema CERLUM de Supabase');
      }
    } catch (err) {
      this.logger.error('Fallo crítico al conectar con Supabase');
    }
  }

  getClient() {
    return this.supabase;
  }
}