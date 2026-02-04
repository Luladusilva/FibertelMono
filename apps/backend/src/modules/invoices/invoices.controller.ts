import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

// SEGURIDAD Y ROLES
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Invoices (Gestión de Deuda)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  /**
   * GENERAR DEUDA (Individual)
   * Solo Admin puede crear deudas manualmente.
   */
  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Registrar una deuda/cuenta por cobrar (Solo Admin)' })
  create(@Body() createInvoiceDto: CreateInvoiceDto) {
    return this.invoicesService.create(createInvoiceDto);
  }

  /**
   * GENERADOR MASIVO DE MES
   * Dispara la creación de deudas para todos los servicios activos del periodo.
   */
  @Post('generate-monthly')
  @Roles('admin')
  @ApiOperation({ summary: 'Generar deudas del mes para todos los servicios activos' })
  generateMonthly(@Query('period') period: string) {
    return this.invoicesService.generateMonthlyInvoices(period);
  }

  /**
   * LISTAR TODAS LAS DEUDAS (Panel Admin)
   */
  @Get()
  @Roles('admin', 'technician')
  @ApiOperation({ summary: 'Listar todas las deudas del sistema (Admin/Técnicos)' })
  findAll() {
    return this.invoicesService.findAll();
  }

  /**
   * VER MIS DEUDAS (App Móvil - Cliente)
   * Extraemos el userId del token JWT para asegurar que el cliente solo vea sus deudas.
   */
  @Get('my-debts')
  @Roles('customer')
  @ApiOperation({ summary: 'Consultar deudas del cliente autenticado (App Móvil)' })
  findMyDebts(@Request() req) {
    // req.user.userId viene del payload del JWT decodificado
    return this.invoicesService.findByCustomer(req.user.userId);
  }

  /**
   * CONSULTAR DEUDA ESPECÍFICA POR ID
   */
  @Get(':id')
  @Roles('admin', 'technician', 'customer')
  @ApiOperation({ summary: 'Ver detalle de una deuda específica' })
  findOne(@Param('id') id: string) {
    return this.invoicesService.findOne(id);
  }

  /**
   * ACTUALIZAR DEUDA
   * Útil para vincular el link de Izipay o marcar como pagado manualmente.
   */
  @Patch(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Actualizar estado de deuda o link de pago (Solo Admin)' })
  update(@Param('id') id: string, @Body() updateInvoiceDto: UpdateInvoiceDto) {
    return this.invoicesService.update(id, updateInvoiceDto);
  }

  /**
   * ELIMINAR REGISTRO
   */
  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Eliminar registro de deuda' })
  remove(@Param('id') id: string) {
    return this.invoicesService.remove(id);
  }  
}