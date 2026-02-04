import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SupabaseService } from '../../supabase.service';
import { UispIntegrationService } from '../../integrations/uisp/uisp.service';
import { InvoicesService } from '../invoices/invoices.service';
import { PaymentsService } from '../payments/payments.service';
import { NotificationService } from 'src/integrations/notifications/notification.service';

@Injectable()
export class TasksService {
    private readonly logger = new Logger(TasksService.name);

    constructor(
        private readonly supabaseService: SupabaseService,
        private readonly uispIntegration: UispIntegrationService,
        private readonly invoicesService: InvoicesService,
        private readonly paymentsService: PaymentsService,
        private readonly notificationService: NotificationService,
    ) {}

    /**
     * 1: CRON: REINTENTO COMBO UISP (CLIENTE + SERVICIO)
     * Reintenta sincronizar servicios que quedaron en 'pending' o 'error'.
     * Frecuencia: Cada 5 minutos.
     */
    @Cron(CronExpression.EVERY_5_MINUTES)
    async handlePendingServicesSync() {
        this.logger.log('--- CRON: REINTENTO COMBO UISP (CLIENTE + SERVICIO) ---');
        const supabase = this.supabaseService.getClient();

        // 1. Buscamos en 'services' los registros pendientes o con error
        const { data: pendingServices, error } = await supabase
            .from('services')
            .select(`
                *,
                customer:customers(*),
                plan:plans(uisp_plan_id)
            `)
            .or('sync_status.eq.error,sync_status.eq.pending')
            .lt('sync_attempts', 10); // Límite de 10 reintentos

        if (error) {
            this.logger.error(`Error consultando servicios pendientes: ${error.message}`);
            return;
        }

        if (!pendingServices || pendingServices.length === 0) {
            this.logger.log('No hay servicios pendientes de sincronización UISP.');
            return;
        }

        for (const service of pendingServices) {
            try {
                if (!service.customer) {
                    this.logger.warn(`Servicio ${service.id} no tiene cliente asociado. Saltando...`);
                    continue;
                }

                // --- [EL FRENO DE MANO] ---
                // Bloqueo inmediato para evitar concurrencia entre ciclos del cron
                await supabase
                    .from('services')
                    .update({ sync_status: 'processing' }) 
                    .eq('id', service.id);

                this.logger.log(`Iniciando proceso UISP para Servicio: ${service.id} (Bloqueado)`);

                // 2. Ejecutamos el proceso pesado en UISP (Crea cliente y servicio allá)
                const syncResult = await this.uispIntegration.createFullInstallation(
                    service.customer, 
                    { 
                        ...service, 
                        uisp_plan_id: service.plan?.uisp_plan_id 
                    }
                );

                if (syncResult && syncResult.uispClientId && syncResult.uispServiceId) {
                    // 3. ÉXITO: Actualizamos IDs y marcamos como 'ok'
                    await Promise.all([
                        supabase.from('customers')
                            .update({ 
                                uisp_client_id: syncResult.uispClientId, 
                                uisp_sync_status: 'ok' 
                            })
                            .eq('id', service.customer_id),
                        
                        supabase.from('services')
                            .update({ 
                                sync_status: 'ok', 
                                uisp_service_id: syncResult.uispServiceId,
                                last_uisp_sync: new Date(),
                                sync_attempts: (service.sync_attempts || 0) + 1
                            })
                            .eq('id', service.id)
                    ]);
                    
                    this.logger.log(`✅ Sincronización exitosa: Cliente UISP ${syncResult.uispClientId}`);
                } else {
                    throw new Error('La integración de UISP no retornó los IDs requeridos.');
                }

            } catch (e) {
                this.logger.error(`❌ Fallo reintento para servicio ${service.id}: ${e.message}`);
                
                // 4. ERROR: Regresamos a estado 'error' para que se reintente en 5 minutos
                await supabase
                    .from('services')
                    .update({ 
                        sync_status: 'error',
                        sync_attempts: (service.sync_attempts || 0) + 1,
                        last_uisp_sync: new Date()
                    })
                    .eq('id', service.id);
            }
        }
    }

    /**
     * 2. AVISO PREVENTIVO DE PAGO (3 DÍAS ANTES)
     * Envía mensaje: "Ve a pagar a tu App Fibertel"
     * CON FRENO DE MANO: No repite mensajes si se reinicia el sistema.
     */
    @Cron('0 8 * * *') 
    async handlePreventiveNotifications() {
        this.logger.log('--- CRON: WHATSAPP PREVENTIVO (T-3) ---');
        const supabase = this.supabaseService.getClient();

        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + 3);
        const targetDateStr = targetDate.toISOString().split('T')[0];

        // 1. Buscamos facturas pendientes QUE NO hayan sido notificadas aún
        const { data: invoices, error } = await supabase
            .from('invoices')
            .select('*, service:services(customer:customers(*))')
            .eq('status', 'pending')
            .eq('due_date', targetDateStr)
            .eq('preventive_notified', false); // <-- FILTRO DE SEGURIDAD

        if (error) {
            this.logger.error(`Error al consultar facturas preventivas: ${error.message}`);
            return;
        }

        if (!invoices || invoices.length === 0) {
            this.logger.log('No hay avisos preventivos pendientes para hoy.');
            return;
        }

        for (const inv of invoices) {
            const customer = inv.service?.customer;
            
            if (customer?.phone) {
                try {
                    // 2. Enviamos el recordatorio por WhatsApp
                    await this.notificationService.sendReminder(
                        customer.phone, 
                        customer.full_name, 
                        'preventive'
                    );

                    // 3. EL FRENO: Marcamos como notificado en Supabase inmediatamente
                    await supabase
                        .from('invoices')
                        .update({ preventive_notified: true })
                        .eq('id', inv.id);

                    this.logger.log(`✅ WhatsApp preventivo enviado y registrado para: ${customer.full_name}`);
                } catch (e) {
                    this.logger.error(`❌ Error notificando a ${customer.full_name}: ${e.message}`);
                }
            }
        }
    }

    /**
     * 3. GENERACIÓN DE DEUDA DIARIA (Billing Engine)
     * CON FRENO DE MANO: Evita duplicar deudas si el servidor se reinicia.
     */
    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
    async handleDailyBilling() {
        this.logger.log('--- CRON: GENERACIÓN DE FACTURAS ---');
        const today = new Date();
        const dayOfMonth = today.getDate();
        // Genera el periodo actual, ej: "2026-02"
        const period = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

        const supabase = this.supabaseService.getClient();

        // 1. Buscamos servicios que les toca pagar hoy
        const { data: services, error } = await supabase
            .from('services')
            .select('*')
            .eq('billing_day', dayOfMonth)
            .eq('status', 'active');

        if (error || !services || services.length === 0) return;

        for (const service of services) {
            try {
                // --- [EL FRENO DE MANO] ---
                // Verificamos si ya se generó la factura para este servicio en este periodo específico
                const { data: existingInvoice } = await supabase
                    .from('invoices')
                    .select('id')
                    .eq('service_id', service.id)
                    .eq('period', period)
                    .maybeSingle(); // Si encuentra algo, es que ya se procesó

                if (existingInvoice) {
                    this.logger.warn(`Factura saltada: El servicio ${service.id} ya tiene factura para el periodo ${period}.`);
                    continue; // Pasa al siguiente servicio sin hacer nada
                }

                // 2. Si no existe, creamos la deuda
                await this.invoicesService.create({
                    service_id: service.id,
                    period: period,
                    total: service.monthly_amount,
                    due_date: today.toISOString().split('T')[0], 
                    status: 'pending'
                });

                this.logger.log(`✅ Deuda generada exitosamente para servicio ${service.id} - Periodo ${period}`);

            } catch (e) {
                this.logger.error(`❌ Error facturando servicio ${service.id}: ${e.message}`);
            }
        }
    }

    /**
     * 4. RECORDATORIO DE DEUDA VENCIDA (T+3)
     * CON FRENO DE MANO: Usa 'overdue_notified' para evitar spam de avisos de corte.
     */
    @Cron('0 9 * * *')
    async handleOverdueReminders() {
        this.logger.log('--- CRON: WHATSAPP DEUDA VENCIDA (T+3) ---');
        const supabase = this.supabaseService.getClient();
        
        const overdueDate = new Date();
        overdueDate.setDate(overdueDate.getDate() - 3); 
        const overdueDateStr = overdueDate.toISOString().split('T')[0];

        // 1. Filtramos por facturas vencidas QUE NO hayan sido notificadas aún
        const { data: overdueInvoices, error } = await supabase
            .from('invoices')
            .select('*, service:services(customer:customers(*))')
            .eq('status', 'pending')
            .eq('due_date', overdueDateStr)
            .eq('overdue_notified', false); // <--- EL CANDADO

        if (error) {
            this.logger.error(`Error consultando deudas vencidas: ${error.message}`);
            return;
        }

        if (!overdueInvoices || overdueInvoices.length === 0) {
            this.logger.log('No hay avisos de deuda vencida para enviar hoy.');
            return;
        }

        for (const inv of overdueInvoices) {
            const customer = inv.service?.customer;
            
            if (customer?.phone) {
                try {
                    // 2. Enviamos el recordatorio de corte
                    await this.notificationService.sendReminder(
                        customer.phone, 
                        customer.full_name, 
                        'overdue'
                    );

                    // 3. REGISTRAMOS EN LA MEMORIA (DB)
                    await supabase
                        .from('invoices')
                        .update({ overdue_notified: true })
                        .eq('id', inv.id);

                    this.logger.log(`✅ Aviso de corte enviado y bloqueado para: ${customer.full_name}`);
                } catch (e) {
                    this.logger.error(`❌ Error notificando corte a ${customer.full_name}: ${e.message}`);
                }
            }
        }
    }

    


    /**
     * 6. REINTENTO DE FACTURACIÓN ELECTRÓNICA (Nubefact)
     * Misión: Buscar facturas PAGADAS que no tienen comprobante legal en cerlum.electronic_documents.
     * FRECUENCIA: CADA 2 MINUTOS
     */
    @Cron('*/2 * * * *')
    async handlePendingElectronicBilling() {
        this.logger.log('--- CRON: REINTENTO FACTURACIÓN NUBEFACT ---');
        const supabase = this.supabaseService.getClient();

        // 1. Buscamos solo las PAGADAS que NO tengan documento electrónico asociado
        const { data: pendingInvoices } = await supabase
            .from('invoices')
            .select(`
                *,
                electronic_documents!left(id)
            `)
            .eq('status', 'paid') 
            .is('electronic_documents.id', null);

        if (!pendingInvoices || pendingInvoices.length === 0) return;

        for (const inv of pendingInvoices) {
            try {
                // --- EL FRENO DEFINITIVO ---
                // Pasamos a 'invoiced' ANTES de llamar a la API. 
                // Esto "esconde" la factura de cualquier otro proceso.
                await supabase.from('invoices')
                    .update({ status: 'invoiced' }) 
                    .eq('id', inv.id);

                this.logger.warn(`Factura ${inv.id} movida a INVOICED. Llamando a Nubefact...`);

                // 2. Intentamos generar el documento legal
                await this.paymentsService.triggerLateInvoicing(inv);
                
                this.logger.log(`✅ Proceso legal terminado para factura ${inv.id}`);

            } catch (e) {
                this.logger.error(`❌ Error en Nubefact para factura ${inv.id}: ${e.message}`);
                
                // Si falló, la regresamos a 'paid' para que el Cron la vuelva a intentar en 2 minutos.
                await supabase.from('invoices')
                    .update({ status: 'paid' })
                    .eq('id', inv.id);
            }
        }
    }

    /**
     * CRON: SINCRONIZACIÓN DE ESPEJO CON UISP
     * Revisa si Fibertel suspendió o activó a alguien en el CRM oficial.
     */
    private isSyncingUisp = false; // Variable de control en la clase

    /**
     * CRON: SINCRONIZACIÓN DE ESPEJO CON UISP
     * Freno de mano: Evita que dos sincronizaciones corran al mismo tiempo.
     */
    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
    async syncStatusFromUisp() {
        // --- [FRENO DE MANO DE CONCURRENCIA] ---
        if (this.isSyncingUisp) {
            this.logger.warn('⚠️ Sincronización UISP ya está en curso. Saltando este ciclo.');
            return;
        }

        this.isSyncingUisp = true; // Cerramos el paso
        this.logger.log('--- CRON: SINCRONIZANDO ESTADOS CON UISP CRM ---');
        
        try {
            const supabase = this.supabaseService.getClient();
            
            const { data: services } = await supabase
                .from('services')
                .select('id, uisp_service_id, status')
                .not('uisp_service_id', 'is', null);

            if (!services || services.length === 0) {
                this.isSyncingUisp = false;
                return;
            }

            for (const srv of services) {
                try {
                    const uispStatus = await this.uispIntegration.getServiceStatus(srv.uisp_service_id);
                    
                    if (uispStatus !== 'error' && uispStatus !== srv.status) {
                        this.logger.warn(`Sincronizando: Servicio ${srv.id} -> ${uispStatus}`);
                        
                        await supabase
                            .from('services')
                            .update({ status: uispStatus })
                            .eq('id', srv.id);
                    }
                } catch (srvError) {
                    this.logger.error(`Error en servicio individual ${srv.id}: ${srvError.message}`);
                }
            }
        } finally {
            // --- [LIBERAR EL FRENO] ---
            // El finally asegura que aunque el código falle, el freno se suelte para mañana
            this.isSyncingUisp = false;
            this.logger.log('--- FIN DE SINCRONIZACIÓN UISP ---');
        }
    }
}