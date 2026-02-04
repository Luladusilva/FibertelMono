import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { SupabaseService } from '../../supabase.service';
import { CreateElectronicDocumentDto } from './dto/create-electronic-document.dto';
import { NubefactService } from 'src/integrations/nubefact/nubefact.service'; // Asegúrate que la ruta sea correcta
import { NotificationService } from 'src/integrations/notifications/notification.service';

@Injectable()
export class ElectronicDocumentsService {
  private readonly logger = new Logger(ElectronicDocumentsService.name);
  private readonly table = 'electronic_documents';

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly nubefactService: NubefactService,
    private readonly notificationService: NotificationService, 
  ) {}

  async create(dto: CreateElectronicDocumentDto) {
    const supabase = this.supabaseService.getClient();

    // 1. Definir la serie según el tipo (puedes jalar esto de variables de entorno o config)
    const series = dto.type === 'FACTURA' ? 'FFF1' : 'BBB1';

    // 2. OBTENER EL CORRELATIVO REAL (DINÁMICO)
    const nextNumber = await this.getNextNumber(series);
    this.logger.log(`Asignando correlativo ${series}-${nextNumber} para ${dto.customer_name}`);

    // 3. LLAMADA A NUBEFACT: Pasamos el número calculado
    // Agregamos el campo 'next_number' al objeto que enviamos al integrador
    const nbResponse = await this.nubefactService.generateDocument({
      ...dto,
      series: series,
      next_number: nextNumber 
    });

    // 4. MAPEO Y GUARDADO (Tal cual lo definimos antes)
    const dataToSave = {
      invoice_id: dto.invoice_id,
      payment_id: dto.payment_id || null,
      type: dto.type,
      series: series, // Usamos la serie calculada
      number: nextNumber, // Usamos el número calculado
      external_id: nbResponse.codigo_unico,
      pdf_url: nbResponse.enlace_del_pdf,
      xml_url: nbResponse.enlace_del_xml,
      sunat_status: 'ACEPTADO',
      response_data: nbResponse
    };

    const { data, error } = await supabase
      .from(this.table)
      .insert([dataToSave])
      .select()
      .single();

    if (error) throw new BadRequestException(`Fallo en BD: ${error.message}`);

    // 6. DISPARADOR DE WHATSAPP (Post-procesamiento legal)
    if (nbResponse.enlace_del_pdf && dto.customer_phone) {
      try {
        // Enviamos el PDF y el mensaje de agradecimiento al cliente de Fibertel
        await this.notificationService.sendInvoicePdf(
          dto.customer_phone,
          dto.customer_name,
          nbResponse.enlace_del_pdf
        );
        this.logger.log(`✅ WhatsApp enviado con éxito a ${dto.customer_name}`);
      } catch (wsError) {
        // Si el WhatsApp falla (ej. Token expirado), solo lo logueamos para no romper la transacción
        this.logger.error(`⚠️ Error enviando WhatsApp: ${wsError.message}`);
      }
    }

    return data;
  }

  async findAll() {
    const { data, error } = await this.supabaseService.getClient()
      .from(this.table)
      .select(`
        *,
        invoice:invoices(period, total, status)
      `)
      .order('emitted_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.supabaseService.getClient()
      .from(this.table)
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) throw new NotFoundException('Documento electrónico no encontrado');
    return data;
  }

  async findByInvoice(invoiceId: string) {
    const { data, error } = await this.supabaseService.getClient()
      .from(this.table)
      .select('*')
      .eq('invoice_id', invoiceId);

    if (error) throw new BadRequestException(error.message);
    return data;
  }


  /**
   * Obtiene el siguiente número correlativo disponible para una serie específica.
   * @param series Ejemplo: 'F001' o 'B001'
   */
  async getNextNumber(series: string): Promise<number> {
    const supabase = this.supabaseService.getClient();

    // Buscamos el número máximo actual para esa serie
    const { data, error } = await supabase
      .from(this.table)
      .select('number')
      .eq('series', series)
      .order('number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      this.logger.error(`Error obteniendo correlativo: ${error.message}`);
      throw new Error('No se pudo determinar el siguiente número correlativo.');
    }

    // Si no hay registros (primera factura), empezamos en 1. Si hay, sumamos +1.
    return data ? data.number + 1 : 1;
  }
}