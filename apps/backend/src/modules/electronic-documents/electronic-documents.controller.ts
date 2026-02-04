import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ElectronicDocumentsService } from './electronic-documents.service';
import { CreateElectronicDocumentDto } from './dto/create-electronic-document.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Electronic Documents (SUNAT)')
@Controller('electronic-documents')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ElectronicDocumentsController {
  constructor(private readonly service: ElectronicDocumentsService) {}

  @Post()
  @Roles('admin') // Correcto: Solo administradores pueden gatillar facturación manual
  @ApiOperation({ summary: 'Generar y registrar un nuevo comprobante en Nubefact/SUNAT' })
  create(@Body() dto: CreateElectronicDocumentDto) {
    return this.service.create(dto);
  }

  @Get()
  @Roles('admin') // Sugerencia: Quitar 'technician' a menos que sea necesario
  @ApiOperation({ summary: 'Listar todos los documentos electrónicos' })
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @Roles('admin', 'customer') 
  @ApiOperation({ summary: 'Obtener detalle de un documento por UUID' })
  findOne(@Param('id') id: string) {
    // Nota: El service debe filtrar que si es 'customer', el doc le pertenezca
    return this.service.findOne(id);
  }

  @Get('invoice/:invoiceId')
  @Roles('admin', 'customer')
  @ApiOperation({ summary: 'Listar documentos asociados a una factura específica' })
  findByInvoice(@Param('invoiceId') invoiceId: string) {
    return this.service.findByInvoice(invoiceId);
  }
}