import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config'; 
import { UispIntegrationService } from './uisp.service';
import uispConfig from './uisp.config';

/**
 * MÓDULO DE INTEGRACIÓN UISP
 * Encapsula la lógica de comunicación con la infraestructura de red de Fibertel.
 */
@Module({
    imports: [
        // Es vital cargar el archivo de configuración aquí para que el Service lo pueda inyectar
        ConfigModule.forFeature(uispConfig) 
    ],
    providers: [
        UispIntegrationService 
    ],
    exports: [        
        UispIntegrationService 
    ],
})
export class UispIntegrationModule {}