import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { SupabaseService } from '../../supabase.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { UispIntegrationService } from '../../integrations/uisp/uisp.service';

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);
  private readonly table = 'customers';

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly uispIntegrationService: UispIntegrationService,
  ) { }

  async create(createCustomerDto: CreateCustomerDto) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .insert([createCustomerDto])
      .select()
      .single();

    if (error) throw new BadRequestException(`Error en Cerlum: ${error.message}`);
    return data;
  }

  async findAll() {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async findOne(id: string) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) throw new NotFoundException('Cliente no encontrado');
    return data;
  }

  async findByUserId(userId: string) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) throw new NotFoundException('Perfil de cliente no encontrado');
    return data;
  }

  async update(id: string, updateCustomerDto: UpdateCustomerDto) {
    const supabase = this.supabaseService.getClient();
    const { user_id, email, ...dataToUpdate } = updateCustomerDto as any;

    const { data, error } = await supabase
      .from(this.table)
      .update(dataToUpdate)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new BadRequestException(`Error al actualizar: ${error.message}`);
    return data;
  }

  async remove(id: string) {
    const supabase = this.supabaseService.getClient();
    const { error } = await supabase.from(this.table).delete().eq('id', id);
    if (error) throw new BadRequestException(error.message);
    return { deleted: true };
  }

  /**
   * ACTIVAR EN UISP (EL COMBO)
   * Buscamos el servicio pendiente para enviar la instalación completa.
   */
  async activateCustomerInUisp(customerId: string) {
    const supabase = this.supabaseService.getClient();
    const customer = await this.findOne(customerId);

    if (customer.uisp_client_id) {
      return { message: 'Cliente ya activo', uisp_client_id: customer.uisp_client_id };
    }

    // 1. Buscamos el servicio asociado (el que instaló el técnico)
    const { data: service, error: srvError } = await supabase
      .from('services')
      .select('*')
      .eq('customer_id', customerId)
      .eq('sync_status', 'pending')
      .single();

    if (srvError || !service) {
      throw new BadRequestException('No se encontró un servicio pendiente de instalación para este cliente.');
    }

    try {
      // 2. Llamamos al combo: Cliente + Servicio
      const ids = await this.uispIntegrationService.createFullInstallation(customer, service);

      // 3. Actualizamos ambas tablas (Transacción lógica)
      await supabase.from('customers')
        .update({ uisp_client_id: ids.uispClientId, uisp_sync_status: 'ok' })
        .eq('id', customerId);

      await supabase.from('services')
        .update({ uisp_service_id: ids.uispServiceId, sync_status: 'ok' })
        .eq('id', service.id);

      return {
        message: 'Instalación completa exitosa',
        uisp_client_id: ids.uispClientId,
        uisp_service_id: ids.uispServiceId
      };

    } catch (error) {
      this.logger.error(`Fallo UISP: ${error.message}`);
      await supabase.from('customers').update({ uisp_sync_status: 'error' }).eq('id', customerId);
      await supabase.from('services').update({ sync_status: 'error' }).eq('id', service.id);
      throw new BadRequestException('Fallo la sincronización con UISP. El sistema reintentará luego.');
    }
  }
}