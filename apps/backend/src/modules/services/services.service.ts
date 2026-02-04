import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { SupabaseService } from '../../supabase.service';
import { UispIntegrationService } from '../../integrations/uisp/uisp.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';

/**
 * SERVICIO DE GESTIÓN DE INSTALACIONES (SERVICIOS)
 * Maneja el ciclo de vida de las antenas/conexiones y su sincronización con UISP.
 */
@Injectable()
export class ServicesService {
  private readonly logger = new Logger(ServicesService.name);
  private readonly table = 'services';

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly uispIntegration: UispIntegrationService,
  ) {}

  /**
   * MÉTODO: CREAR INSTALACIÓN (ACTIVA COMBO UISP)
   * 1. Guarda el servicio localmente como 'pending'.
   * 2. Intenta la activación completa (Cliente + Plan) en UISP.
   * 3. Si UISP responde, actualiza ambas tablas a 'ok'.
   */
  async create(createServiceDto: CreateServiceDto) {
    const supabase = this.supabaseService.getClient();

    // 1. Preparar registro local
    const newService = {
      ...createServiceDto,
      billing_day: createServiceDto.billing_day || new Date().getDate(),
      sync_status: 'pending', 
      sync_attempts: 0,         
      last_uisp_sync: null   
    };

    const { data: service, error } = await supabase
      .from(this.table)
      .insert([newService])
      .select()
      .single();

    if (error) {
      throw new BadRequestException(`Error en DB local: ${error.message}`);
    }

    // 2. Intentar activación "Combo" en UISP
    // Obtenemos los datos del cliente para el envío completo
    try {
      const { data: fullData } = await supabase
        .from(this.table)
        .select('*, customer:customers(*), plan:plans(uisp_plan_id)')
        .eq('id', service.id)
        .single();

      const syncResult = await this.uispIntegration.createFullInstallation(
        fullData.customer, 
        { ...fullData, uisp_plan_id: fullData.plan.uisp_plan_id }
      );

      if (syncResult.uispClientId && syncResult.uispServiceId) {
        // ÉXITO: Actualizamos Cliente y Servicio
        await Promise.all([
          this.updateSyncStatus(service.id, 'ok', syncResult.uispServiceId),
          supabase.from('customers')
            .update({ uisp_client_id: syncResult.uispClientId, uisp_sync_status: 'ok' })
            .eq('id', service.customer_id)
        ]);
      }
    } catch (error) {
      this.logger.error(`UISP Offline o Error: ${error.message}. El Cron lo retomará.`);
      await this.updateSyncStatus(service.id, 'error');
    }

    return this.findOne(service.id);
  }

  async findMyServices(userId: string) {
    const supabase = this.supabaseService.getClient();
    const { data: customer } = await supabase
      .from('customers').select('id').eq('user_id', userId).single();

    if (!customer) return [];

    const { data, error } = await supabase
      .from(this.table)
      .select('*, plan:plans(name, price)')
      .eq('customer_id', customer.id);

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async findOne(id: string) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .select(`
        *,
        customer:customers(id, full_name, document_number, user_id, uisp_client_id),
        plan:plans(name, price, uisp_plan_id)
      `)
      .eq('id', id)
      .single();

    if (error || !data) throw new NotFoundException('Servicio no encontrado');
    return data;
  }

  async findAll() {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .select('*, customer:customers(full_name, document_number), plan:plans(name, price)');

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  private async updateSyncStatus(id: string, status: 'ok' | 'error', uispId?: string) {
    const supabase = this.supabaseService.getClient();
    await supabase
      .from(this.table)
      .update({ 
        sync_status: status, 
        uisp_service_id: uispId || null,
        last_uisp_sync: new Date(),
        sync_attempts: 1 
      })
      .eq('id', id);
  }

  async update(id: string, updateServiceDto: UpdateServiceDto) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .update({ ...updateServiceDto, sync_status: 'pending' })
      .eq('id', id)
      .select().single();

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async remove(id: string) {
    const supabase = this.supabaseService.getClient();
    const service = await this.findOne(id);
    
    const { error: deleteError } = await supabase.from(this.table).delete().eq('id', id);
    if (deleteError) throw new BadRequestException(deleteError.message);

    // Verificar si el cliente se quedó sin servicios
    const { count } = await supabase
      .from(this.table)
      .select('*', { count: 'exact', head: true })
      .eq('customer_id', service.customer_id);

    if (count === 0) {
      await supabase.from('customers').update({ status: 'suspended' }).eq('id', service.customer_id);
    }

    return { deleted: true };
  }

  
}