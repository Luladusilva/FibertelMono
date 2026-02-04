import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Headers,
  BadRequestException,
  Logger
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { IzipayService } from '../../integrations/izipay/izipay.service';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiHeader, ApiBody } from '@nestjs/swagger';

// SEGURIDAD
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Payments (Dinero y Webhooks)')
@Controller('payments')
export class PaymentsController {

  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly izipayService: IzipayService
  ) { }

  /**
   * GENERAR LINK DE PAGO PARA EL CLIENTE
   * Este es el endpoint que llamarás desde el frontend o un bot de WhatsApp.
   */
  @Post('generate-link/:invoiceId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'customer')
  @ApiOperation({ summary: 'Generar Token de Izipay (QR/Tarjeta) para una factura' })
  async generateLink(@Param('invoiceId') invoiceId: string) {
    return this.paymentsService.generatePaymentUrl(invoiceId);
  }

  /**
   * OBTENER TOKEN DE SEGURIDAD PARA CLIENTE
   * Usado para inicialización manual de Izipay en el Frontend (izenConfig)
   */
  @Post('generate-security-token/:invoiceId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'customer')
  @ApiOperation({ summary: 'Obtener Security Token y Configuración para Izipay Client' })
  async getSecurityToken(@Param('invoiceId') invoiceId: string) {
    return this.paymentsService.getSecurityTokenForInvoice(invoiceId);
  }

  /**
   * WEBHOOK DE IZIPAY (Público pero Validado)
   * Recibe la confirmación de pago automática desde los servidores de Izipay.
   */
  @Post('webhook/izipay')
  @ApiOperation({ summary: 'Recibir notificación de pago desde Izipay' })
  async handleIzipayWebhook(@Body() rawBody: any) {
    // 1. Validar Hash de seguridad de Izipay (API REST usa kr-hash)
    const hash = rawBody['kr-hash'];
    const answer = rawBody['kr-answer'];

    const isValid = this.izipayService.validateHash(answer, hash);
    if (!isValid) {
      this.logger.error('Firma de Webhook Izipay inválida');
      throw new BadRequestException('Invalid signature');
    }

    // 2. Procesar el pago
    return this.paymentsService.processWebhookPayment(rawBody);
  }

  /**
   * MÉTODOS ADMINISTRATIVOS (CRUD)
   */
  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiOperation({ summary: 'Registrar un pago manualmente (Efectivo/Transferencia)' })
  create(@Body() createPaymentDto: CreatePaymentDto) {
    return this.paymentsService.create(createPaymentDto);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'technician')
  findAll() {
    return this.paymentsService.findAll();
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'customer')
  findOne(@Param('id') id: string) {
    return this.paymentsService.findOne(id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  update(@Param('id') id: string, @Body() updatePaymentDto: UpdatePaymentDto) {
    return this.paymentsService.update(id, updatePaymentDto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.paymentsService.remove(id);
  }
}