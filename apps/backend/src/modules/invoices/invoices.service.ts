import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { SupabaseService } from '../../supabase.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { NotificationService } from 'src/integrations/notifications/notification.service';
import { IzipayService } from 'src/integrations/izipay/izipay.service';
import { ElectronicDocumentsService } from 'src/modules/electronic-documents/electronic-documents.service';

@Injectable()
export class InvoicesService {
  private readonly logger = new Logger(InvoicesService.name);
  private readonly table = 'invoices';

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly notificationService: NotificationService,
    private readonly izipayService: IzipayService,
    private readonly electronicDocsService: ElectronicDocumentsService,
  ) {}

  /**
   * MÉTODO: CREAR DEUDA INDIVIDUAL
   */
  async create(createInvoiceDto: CreateInvoiceDto) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from(this.table)
      .insert([{
        ...createInvoiceDto,
        status: createInvoiceDto.status || 'pending'
      }])
      .select()
      .single();

    if (error) {
      if (error.code === '23505') throw new BadRequestException('Ya existe una deuda para este periodo.');
      throw new BadRequestException(error.message);
    }
    return data;
  }

  /**
   * MÉTODO: GENERADOR MASIVO DE DEUDA
   */
  async generateMonthlyInvoices(period: string) {
    const supabase = this.supabaseService.getClient();

    const { data: activeServices, error: sError } = await supabase
      .from('services')
      .select('id, monthly_amount, billing_day')
      .eq('status', 'active');

    if (sError) throw new BadRequestException(sError.message);

    const createdInvoices: any[] = [];

    for (const service of activeServices) {
      const dueDate = `${period}-${String(service.billing_day).padStart(2, '0')}`;
      
      try {
        const invoiceData: CreateInvoiceDto = {
          service_id: service.id,
          period: period,
          total: service.monthly_amount,
          status: 'pending',
          due_date: dueDate
        };

        const invoice = await this.create(invoiceData);
        if (invoice) createdInvoices.push(invoice);
        
      } catch (e) {
        this.logger.warn(`Servicio ${service.id} ya tiene deuda o error: ${e.message}`);
      }
    }

    return { message: `Periodo ${period} procesado`, count: createdInvoices.length, data: createdInvoices };
  }

  

  /**
   * MÉTODO: PROCESAR PAGO EXITOSO (CALLBACK IZZIPAY)
   */
  async markAsPaid(id: string, izipayOrderId: string) {
    const supabase = this.supabaseService.getClient();

    const { data: invoice, error } = await supabase
      .from(this.table)
      .update({ 
        status: 'paid', 
        izipay_order_id: izipayOrderId 
      })
      .eq('id', id)
      .select(`
        *,
        service:services (
          customer:customers (*)
        )
      `) // Traemos los datos del cliente de una vez
      .single();

    if (error) throw new BadRequestException('No se pudo actualizar el pago');

    this.logger.log(`🚀 Pago confirmado. Emitiendo factura en Nubefact para: ${id}`);
    
    // DISPARO AUTOMÁTICO:
    try {
      const customer = invoice.service.customer;
      await this.electronicDocsService.create({
        invoice_id: invoice.id,
        customer_phone: '999999999',
        type: customer.billing_document_type === 'FACTURA' ? 'FACTURA' : 'BOLETA',
        customer_document: customer.document_number,
        customer_name: customer.full_name,
        customer_email: customer.email,
        total: Number(invoice.total),
        period: invoice.period,
        next_number: 1 // El service de Nubefact debería gestionar esto o jalar de config
      });
    } catch (e) {
      this.logger.error(`Error emitiendo comprobante post-pago: ${e.message}`);
      // No lanzamos excepción aquí para no revertir el 'paid' en la BD, 
      // el CRON se encargará de reintentar esto después.
    }

    return invoice;
  }

  /**
   * MÉTODO: BUSCAR DEUDAS POR CLIENTE (CONSOLIDADO)
   */
  async findByCustomer(userId: string) {
    const supabase = this.supabaseService.getClient();

    // 1. Buscamos el ID de la tabla 'customers' que corresponde a este 'userId' de Auth
    const { data: customer, error: cError } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', userId) 
      .single();

    // Si no hay cliente vinculado a ese usuario de login, devolvemos vacío
    if (cError || !customer) {
      this.logger.warn(`No se encontró perfil de cliente para el usuario: ${userId}`);
      return { totalPending: 0, items: [] };
    }

    const realCustomerId = customer.id;

    // 2. Buscamos los servicios asociados a ese cliente real
    const { data: services } = await supabase
      .from('services')
      .select('id, address_text, plan:plans(name)')
      .eq('customer_id', realCustomerId);

    if (!services || services.length === 0) return { totalPending: 0, items: [] };

    const serviceIds = services.map(s => s.id);

    // 3. Traemos solo las deudas con estado 'pending'
    const { data: debts, error: dError } = await supabase
      .from(this.table)
      .select('*')
      .in('service_id', serviceIds)
      .eq('status', 'pending')
      .order('due_date', { ascending: true });

    if (dError) throw new BadRequestException(dError.message);

    const totalPending = debts.reduce((acc, curr) => acc + Number(curr.total), 0);

    return {
      totalPending: Number(totalPending.toFixed(2)),
      count: debts.length,
      items: debts.map(d => ({
        ...d,
        service_info: services.find(s => s.id === d.service_id)
      }))
    };
  }

  // --- MÉTODOS CRUD DE MANTENIMIENTO ---

  async findAll() {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .select(`
        *,
        service:services (
          address_text,
          customer:customers (id, full_name, phone, email, document_number)
        )
      `)
      .order('due_date', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async findOne(id: string) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .select(`
        *,
        service:services (
          *,
          customer:customers (*)
        )
      `)
      .eq('id', id)
      .single();

    if (error || !data) throw new NotFoundException('Factura no encontrada');
    return data;
  }

  async update(id: string, updateInvoiceDto: UpdateInvoiceDto) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from(this.table)
      .update(updateInvoiceDto)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async remove(id: string) {
    const supabase = this.supabaseService.getClient();
    const { error } = await supabase
      .from(this.table)
      .delete()
      .eq('id', id);

    if (error) throw new BadRequestException(error.message);
    return { deleted: true };
  }

  /**
   * MÉTODO PARA EL TASK: Buscar facturas pagadas sin comprobante legal
   */
  async findPaidWithoutDocument() {
    const supabase = this.supabaseService.getClient();

    // Traemos facturas 'paid' y verificamos que NO existan en electronic_documents
    const { data, error } = await supabase
      .from(this.table)
      .select(`
        *,
        service:services (
          customer:customers (*)
        ),
        electronic_documents!left(id)
      `)
      .eq('status', 'paid')
      .is('electronic_documents.id', null); // Filtro clave: "Donde el ID del documento sea nulo"

    if (error) {
      this.logger.error(`Error buscando facturas pendientes de legalizar: ${error.message}`);
      return [];
    }

    return data;
  }
}