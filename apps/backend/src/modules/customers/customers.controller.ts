import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, ForbiddenException } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Customers')
@ApiBearerAuth()
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiOperation({ summary: 'Crear perfil manual (Solo Admin - Emergencias)' })
  create(@Body() createCustomerDto: CreateCustomerDto) {
    return this.customersService.create(createCustomerDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'technician')
  @ApiOperation({ summary: 'Listar todos los clientes (Solo Admin/Técnico)' })
  findAll() {
    return this.customersService.findAll();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Obtener mi propio perfil' })
  async findMe(@Request() req) {
    return this.customersService.findByUserId(req.user.userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'technician', 'customer')
  async findOne(@Param('id') id: string, @Request() req) {
    const user = req.user;
    const customer = await this.customersService.findOne(id);

    if (user.role === 'customer' && customer.user_id !== user.userId) {
      throw new ForbiddenException('No tienes permiso para ver este perfil');
    }
    return customer;
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'technician', 'customer')
  async update(@Param('id') id: string, @Body() updateCustomerDto: UpdateCustomerDto, @Request() req) {
    const user = req.user;
    const customer = await this.customersService.findOne(id);

    if (user.role === 'customer' && customer.user_id !== user.userId) {
      throw new ForbiddenException('No tienes permiso para actualizar este perfil');
    }
    return this.customersService.update(id, updateCustomerDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'technician')
  remove(@Param('id') id: string) {
    return this.customersService.remove(id);
  }

  @Post(':id/activate-uisp')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'technician')
  @ApiOperation({ summary: 'Activar combo Cliente+Servicio en UISP' })
  async activateUisp(@Param('id') id: string) {
    return this.customersService.activateCustomerInUisp(id);
  }
}