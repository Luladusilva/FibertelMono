import { Injectable, Logger, BadRequestException, Inject } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import type { ConfigType } from '@nestjs/config';
import uispConfig from './uisp.config';

/**
 * SERVICIO DE INTEGRACIÓN CON UBIQUITI UISP (FIBERTEL)
 * Centraliza la comunicación con el CRM de Ubiquiti.
 */
@Injectable()
export class UispIntegrationService {
    private axiosInstance: AxiosInstance;
    private readonly logger = new Logger('UISP_INTEGRATION');
    private readonly useRealApi: boolean;

    constructor(
        @Inject(uispConfig.KEY)
        private readonly config: ConfigType<typeof uispConfig>,
    ) {
        // Configuramos si usamos la API real basado en el archivo de configuración
        this.useRealApi = this.config.mode === 'production';

        this.axiosInstance = axios.create({
            baseURL: this.config.url,
            timeout: this.config.timeout,
            headers: {
                'x-auth-token': this.config.apiKey || 'no-key',
                'Content-Type': 'application/json',
            },
        });
    }

    /**
     * 1. OBTENER PLANES
     * GET /crm/service-plans
     * Se usa para mapear los IDs numéricos de UISP con los planes locales de Cerlum.
     */
    async getUispPlans() {
        try {
            this.logger.log('Consultando planes en UISP...');
            const response = await this.axiosInstance.get('/crm/service-plans');
            return { success: true, plans: response.data };
        } catch (error) {
            this.logger.error(`Error obteniendo planes: ${error.response?.data?.message || error.message}`);
            return { success: false, plans: [] };
        }
    }

    /**
     * 2. CREAR INSTALACIÓN COMPLETA (CLIENTE + SERVICIO)
     * POST /crm/clients
     * Aprovecha el endpoint "combo" de UISP para dar de alta al cliente y su plan a la vez.
     */
    async createFullInstallation(profileData: any, serviceData: any) {
        if (!this.useRealApi) {
            this.logger.warn(`[SIMULACIÓN] Creando combo Cliente/Servicio para: ${profileData.full_name}`);
            return { 
                uispClientId: `SIM-CLI-${Math.floor(Math.random() * 1000)}`,
                uispServiceId: `SIM-SRV-${Math.floor(Math.random() * 1000)}`
            };
        }

        try {
            // Separación de nombre para formato CRM
            const [firstName, ...lastNameParts] = (profileData.full_name || 'Nuevo Cliente').split(' ');
            const lastName = lastNameParts.join(' ') || 'S/A';

            const payload = {
                firstName,
                lastName,
                street1: serviceData.address_text || profileData.address || 'Dirección no especificada',
                email: profileData.email,
                phone: profileData.phone,
                clientType: profileData.document_type === 'RUC' ? 2 : 1, 
                companyName: profileData.document_type === 'RUC' ? profileData.full_name : null,
                userIdent: profileData.document_number,
                isLead: false,
                // --- DATOS DEL SERVICIO (EL COMBO) ---
                servicePlanId: String(serviceData.uisp_plan_id), // ID numérico empatado
                note: 'Creado desde App Fibertel',
                location: {
                    latitude: Number(serviceData.latitude) || 0,
                    longitude: Number(serviceData.longitude) || 0
                }
            };

            const response = await this.axiosInstance.post('/crm/clients', payload);

            // De la respuesta 200 que analizamos, extraemos ambos IDs
            return { 
                uispClientId: response.data.ucrm.client.id, 
                uispServiceId: response.data.ucrm.service.id 
            }; 
        } catch (error) {
            this.logger.error(`Error en combo UISP: ${error.response?.data?.message || error.message}`);
            throw new BadRequestException('Fallo la creación de instalación completa en UISP');
        }
    }
    
    /**
     * CONSULTAR ESTADO REAL EN UISP
     * Solo lee la info de UISP para actualizar Cerlum.
     */
    async getServiceStatus(uispServiceId: string) {
        try {
            const response = await this.axiosInstance.get(`/crm/services/${uispServiceId}`);
            // UISP devuelve un campo llamado 'status'. 
            // 1 = Active, 3 = Suspended
            return response.data.status; 
        } catch (error) {
            this.logger.error(`Error consultando estado en UISP: ${error.message}`);
            return null;
        }
    }
}