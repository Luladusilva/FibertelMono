import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto'; 
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ClientRegisterDto } from './dto/client-register.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Auth')
@ApiBearerAuth() 
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  //@UseGuards(JwtAuthGuard, RolesGuard) // Activamos ambos porteros
  //@Roles('admin') // Restricción total: Solo el Admin de Fibertel
  @ApiOperation({ summary: 'Registrar un nuevo usuario (Solo Admin)' })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión y obtener el token JWT' })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('signup-client') 
  @ApiOperation({ summary: 'registro solo para clientes' })
  async clientSignUp(@Body() dto: ClientRegisterDto) {
    return this.authService.clientRegister(dto);
  }
}