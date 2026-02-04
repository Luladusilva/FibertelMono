import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, ForbiddenException } from '@nestjs/common';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Services (Instalaciones)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Post()
  @Roles('admin', 'technician')
  @ApiOperation({ summary: 'Registrar nueva instalación (Activa UISP automáticamente)' })
  create(@Body() createServiceDto: CreateServiceDto) {
    return this.servicesService.create(createServiceDto);
  }

  @Get()
  @Roles('admin', 'technician')
  @ApiOperation({ summary: 'Ver todas las instalaciones de la red' })
  findAll() {
    return this.servicesService.findAll();
  }

  @Get('my-services')
  @Roles('admin', 'technician', 'customer')
  @ApiOperation({ summary: 'Listar servicios del cliente logueado (App)' })
  findMyServices(@Request() req) {
    return this.servicesService.findMyServices(req.user.userId);
  }

  @Get(':id')
  @Roles('admin', 'technician', 'customer')
  async findOne(@Param('id') id: string, @Request() req) {
    const user = req.user;
    const service = await this.servicesService.findOne(id);

    if (user.role === 'customer' && service.customer.user_id !== user.userId) {
      throw new ForbiddenException('No tienes permiso para ver esta instalación');
    }
    return service;
  }

  @Patch(':id')
  @Roles('admin', 'technician')
  update(@Param('id') id: string, @Body() updateServiceDto: UpdateServiceDto) {
    return this.servicesService.update(id, updateServiceDto);
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Eliminar instalación (Solo Admin)' })
  remove(@Param('id') id: string) {
    return this.servicesService.remove(id);
  }

}
