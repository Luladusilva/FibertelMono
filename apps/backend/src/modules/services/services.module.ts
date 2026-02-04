import { Module } from '@nestjs/common';
import { ServicesService } from './services.service';
import { ServicesController } from './services.controller';


// --- INTEGRACIONES Y DEPENDENCIAS ---
import { UispIntegrationModule } from '../../integrations/uisp/uisp.module';
import { CustomersModule } from '../customers/customers.module';

/**
 * MÓDULO DE SERVICIOS (INSTALACIONES)
 * Encapsula la gestión de contratos de internet y su sincronización técnica.
 */
@Module({
  imports: [
    CustomersModule, // Permite usar CustomersService para el "combo" UISP
    UispIntegrationModule // Motor de comunicación con el CRM de Ubiquiti
  ],
  controllers: [ServicesController],
  providers: [
    ServicesService,
  ],
  exports: [ServicesService]
})
export class ServicesModule { }