import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { SupabaseService } from '../../supabase.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { IzipayService } from '../../integrations/izipay/izipay.service';

import { NubefactService } from '../../integrations/nubefact/nubefact.service';
import { ElectronicDocumentsService } from '../electronic-documents/electronic-documents.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly table = 'payments';

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly izipayService: IzipayService,
    private readonly nubefactService: NubefactService,
    private readonly electronicDocsService: ElectronicDocumentsService,
  ) { }

  /**
   * GENERAR LINK DE PAGO (Para enviar al cliente)
   * Este método conecta con Izipay para obtener la URL de pago.
   */
  async generatePaymentUrl(invoiceId: string) {
    const supabase = this.supabaseService.getClient();

    const { data: invoice, error } = await supabase
      .from('invoices')
      .select('*, service:services(customer:customers(*))')
      .eq('id', invoiceId)
      .single();

    if (error || !invoice) throw new NotFoundException('Factura no encontrada');

    const customer = invoice.service.customer;

    // CONFIGURACIÓN DE SOLO QR:
    // En el paymentMethods de Izipay solo pedimos QR y YAPE_CODE
    const paymentSession = await this.izipayService.createPaymentSession(
      invoice.total,
      `${invoice.service_id}|${invoice.id}`,
      {
        email: customer.email || 'cliente@fibertel.com',
        id: customer.id,
      },
    );

    return {
      token: paymentSession.answer.formToken,
      orderId: `${invoice.service_id}|${invoice.id}`
    };
  }

  /**
   * GENERAR TOKEN DE SEGURIDAD (Para inicialización Cliente)
   * Devuelve los parámetros necesarios para configurar iziConfig en el frontend.
   */
  async getSecurityTokenForInvoice(invoiceId: string) {
    const supabase = this.supabaseService.getClient();

    const { data: invoice, error } = await supabase
      .from('invoices')
      .select('*, service:services(customer:customers(*))')
      .eq('id', invoiceId)
      .single();

    if (error || !invoice) throw new NotFoundException('Factura no encontrada');

    const transactionId = `TXN-${Date.now()}`;
    const orderId = `${invoice.service_id}|${invoice.id}`;

    // Generamos el security token
    const securityToken = await this.izipayService.generateSecurityToken(
      invoice.total,
      orderId,
      transactionId
    );

    // Retornamos la configuración exacta que pide el frontend
    return {
      securityToken,
      transactionId,
      merchantCode: '89569612', // Valor quemado o sacado de config 
      orderId,
      amount: invoice.total.toFixed(2),
      currency: 'PEN',
      email: invoice.service.customer.email
    };
  }

  /**
   * PROCESAR PAGO (Lógica de Reparto a Allocations)
   * Se ejecuta cuando el Webhook de Izipay confirma el éxito.
   */
  /**
 * PROCESAR PAGO (Lógica de Reparto a Allocations + Nubefact)
 */
  async create(createPaymentDto: CreatePaymentDto) {
    const supabase = this.supabaseService.getClient();

    // 1. Registrar el Pago
    const { data: payment, error: pError } = await supabase
      .from(this.table)
      .insert([{
        customer_id: createPaymentDto.customer_id,
        amount_received: createPaymentDto.amount_received,
        payment_method: createPaymentDto.payment_method,
        transaction_reference: createPaymentDto.transaction_reference,
        raw_webhook_data: createPaymentDto.raw_webhook_data,
        payment_date: new Date()
      }])
      .select()
      .single();

    if (pError) throw new BadRequestException(`Error en pago: ${pError.message}`);

    // 2. Buscar facturas pendientes
    const { data: pendingInvoices } = await supabase
      .from('invoices')
      .select('*, service:services(customer:customers(*))')
      .eq('status', 'pending')
      .eq('service_id', createPaymentDto.service_id)
      .order('due_date', { ascending: true });

    let remainingMoney = Number(createPaymentDto.amount_received);

    if (pendingInvoices && pendingInvoices.length > 0) {
      for (const invoice of pendingInvoices) {
        if (remainingMoney <= 0) break;

        const invoiceTotal = Number(invoice.total);
        const amountToApply = Number(Math.min(remainingMoney, invoiceTotal).toFixed(2));

        // 3. Crear Alocación de Pago
        await supabase
          .from('payment_allocations')
          .insert([{
            payment_id: payment.id,
            invoice_id: invoice.id,
            amount_applied: amountToApply
          }]);

        // 4. Si se cancela la factura, generar Comprobante Legal
        if (amountToApply >= invoiceTotal) {
          await supabase
            .from('invoices')
            .update({ status: 'paid' })
            .eq('id', invoice.id);

          try {
            const customer = invoice.service.customer;
            
            // DELEGACIÓN: Ya no llames a Nubefact aquí. 
            // Deja que electronicDocsService calcule series y números.
            await this.electronicDocsService.create({
              invoice_id: invoice.id,
              customer_phone: '999999999',
              payment_id: payment.id,
              type: customer.billing_document_type === 'FACTURA' ? 'FACTURA' : 'BOLETA',
              customer_document: customer.document_number,
              customer_name: customer.full_name,
              customer_address: customer.address,
              customer_email: customer.email,
              total: invoiceTotal,
              period: invoice.period
              // next_number ya no se envía, se calcula dentro del service
            });

          } catch (err) {
            // Si falla Nubefact, el log nos avisa, pero el pago queda registrado.
            // El Task de cada 2 min lo intentará de nuevo.
            this.logger.error(`Error al emitir comprobante legal para factura ${invoice.id}: ${err.message}`);
          }
        }
        remainingMoney = Number((remainingMoney - amountToApply).toFixed(2));
      }
    }
    return { payment, status: 'Pago procesado exitosamente' };
}

  // --- MÉTODOS CRUD RESTANTES ---
  async findAll() {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .select('*, customer:customers(id,full_name, document_number, email)')
      .order('payment_date', { ascending: false });
    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async findOne(id: string) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .select('*, allocations:payment_allocations(*)')
      .eq('id', id)
      .single();
    if (error || !data) throw new NotFoundException('Pago no encontrado');
    return data;
  }

  async update(id: string, updatePaymentDto: UpdatePaymentDto) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from(this.table)
      .update(updatePaymentDto)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async remove(id: string) {
    const supabase = this.supabaseService.getClient();
    const { error } = await supabase.from(this.table).delete().eq('id', id);
    if (error) throw new BadRequestException(error.message);
    return { deleted: true };
  }

  /**
   * REINTENTO DE FACTURACIÓN (Llamado por el Cron de Tasks)
   * Se encarga de recolectar la data necesaria y delegar la creación legal.
   */
  async triggerLateInvoicing(invoice: any) {
    const supabase = this.supabaseService.getClient();

    try {
      // 1. Extraer cliente desde la relación cargada por el Task
      const customer = invoice.service?.customer;
      
      if (!customer) {
        throw new Error(`La factura ${invoice.id} no tiene un cliente asociado.`);
      }

      // 2. Buscamos el pago relacionado en la tabla de asignaciones
      // Esto es vital para llenar la columna payment_id en cerlum.electronic_documents
      const { data: allocation, error: allocError } = await supabase
        .from('payment_allocations')
        .select('payment_id')
        .eq('invoice_id', invoice.id)
        .limit(1)
        .maybeSingle();

      if (allocError) {
        this.logger.warn(`No se pudo encontrar un pago asociado para la factura ${invoice.id}`);
      }

      // 3. DELEGACIÓN TOTAL AL SERVICIO EXPERTO
      // No procesamos nada de Nubefact aquí; solo enviamos la "materia prima"
      await this.electronicDocsService.create({
        invoice_id: invoice.id,
        customer_phone: '999999999',
        payment_id: allocation?.payment_id || null, // Enviamos null si no existe pago aún
        type: customer.billing_document_type === 'FACTURA' ? 'FACTURA' : 'BOLETA',
        customer_document: customer.document_number,
        customer_name: customer.full_name,
        customer_address: customer.address || "LIMA - PERU",
        customer_email: customer.email,
        total: Number(invoice.total),
        period: invoice.period,
      });

      this.logger.log(`✅ Reintento exitoso: Factura ${invoice.id} enviada a procesamiento legal.`);
    } catch (err) {
      this.logger.error(`❌ Falló reintento para Factura ${invoice.id}: ${err.message}`);
      // Lanzamos el error para que el CronJob en TasksService registre el fallo en los logs
      throw err; 
    }
  }


  /**
 * PROCESAR WEBHOOK DE IZIPAY
 * Mapea los datos externos y ejecuta el reparto de dinero.
 */
  async processWebhookPayment(rawBody: any) {
    const answer = typeof rawBody['kr-answer'] === 'string'
      ? JSON.parse(rawBody['kr-answer'])
      : rawBody['kr-answer'];

    const transaction = answer.transactions[0];
    const orderDetails = answer.orderDetails;

    // LÓGICA DE MAPEO ESTRICTO:
    // Si Izipay dice que fue con QR o Yape, lo asignamos. 
    // Por defecto lo mandamos a 'QR' si no es ninguno de los dos.
    let mappedMethod = 'QR';
    if (transaction.paymentMethodType === 'YAPE_CODE') {
      mappedMethod = 'YAPE';
    }

    const paymentData: CreatePaymentDto = {
      customer_id: answer.customer.reference,
      service_id: orderDetails.orderId.split('|')[0],
      amount_received: transaction.amount / 100,
      payment_method: mappedMethod, // Aquí usamos el método restringido
      transaction_reference: transaction.uuid,
      raw_webhook_data: rawBody
    };

    if (!paymentData.customer_id || !paymentData.service_id) {
      throw new BadRequestException('Datos del Webhook incompletos');
    }

    return this.create(paymentData);
  }
}