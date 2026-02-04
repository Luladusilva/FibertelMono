import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as nodemailer from 'nodemailer';

@Injectable()
export class NotificationService {
    private readonly logger = new Logger('NOTIFICATION_SERVICE');

    // Variables de Meta (Configuradas en tu .env)
    private readonly fbToken = process.env.FB_WHATSAPP_TOKEN;
    private readonly phoneNumberId = process.env.FB_PHONE_NUMBER_ID;
    private readonly fbVersion = process.env.FB_API_VERSION || 'v22.0';

    /**
     * MÉTODO: ENVIAR RECORDATORIO (TEXTO PLANO)
     * Ideal para los avisos de 3 días antes/después.
     */
    async sendReminder(to: string, clientName: string, type: 'preventive' | 'overdue'): Promise<boolean> {
        const message = type === 'preventive'
            ? `Hola ${clientName}, te recordamos que tu recibo de Fibertel vence en 3 días. Puedes pagar desde tu App Fibertel.`
            : `Hola ${clientName}, tu recibo de Fibertel tiene 3 días de vencido. Por favor, realiza tu pago en la App para evitar cortes.`;

        return await this.sendWhatsAppText(to, message);
    }

    /**
     * MÉTODO: ENVIAR PDF (DOCUMENTO)
     * Se dispara cuando Nubefact genera el comprobante.
     */
    async sendInvoicePdf(to: string, clientName: string, pdfUrl: string): Promise<boolean> {
        const textMsg = `¡Gracias por tu pago, ${clientName}! Tu comprobante ha sido generado exitosamente.`;
        
        // Enviamos primero el texto de agradecimiento
        await this.sendWhatsAppText(to, textMsg);

        // Enviamos el documento PDF
        try {
            const url = `https://graph.facebook.com/${this.fbVersion}/${this.phoneNumberId}/messages`;
            const response = await axios.post(
                url,
                {
                    messaging_product: 'whatsapp',
                    to: to.startsWith('51') ? to : `51${to}`,
                    type: 'document',
                    document: {
                        link: pdfUrl,
                        filename: `Boleta_Fibertel_${clientName.replace(/\s+/g, '_')}.pdf`
                    }
                },
                {
                    headers: {
                        Authorization: `Bearer ${this.fbToken}`,
                        'Content-Type': 'application/json',
                    },
                }
            );
            return !!response.data;
        } catch (error) {
            this.logger.error(`[WA-PDF-ERROR] ${error.response?.data?.error?.message || error.message}`);
            return false;
        }
    }

    /**
     * MÉTODO PRIVADO: ENVIAR TEXTO DIRECTO
     */
    private async sendWhatsAppText(to: string, body: string): Promise<boolean> {
        try {
            const url = `https://graph.facebook.com/${this.fbVersion}/${this.phoneNumberId}/messages`;
            const response = await axios.post(
                url,
                {
                    messaging_product: 'whatsapp',
                    to: to.startsWith('51') ? to : `51${to}`,
                    type: 'text',
                    text: { body: body }
                },
                {
                    headers: {
                        Authorization: `Bearer ${this.fbToken}`,
                        'Content-Type': 'application/json',
                    },
                }
            );
            return !!response.data;
        } catch (error) {
            this.logger.error(`[WA-TEXT-ERROR] ${error.response?.data?.error?.message || error.message}`);
            return false;
        }
    }

    /**
     * MÉTODO: ENVIAR CORREO ELECTRÓNICO
     */
    async sendEmail(to: string, subject: string, body: string): Promise<boolean> {
        try {
            const transporter = nodemailer.createTransport({
                host: process.env.EMAIL_HOST,
                port: Number(process.env.EMAIL_PORT),
                secure: true, 
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASS,
                },
            });

            await transporter.sendMail({
                from: `"Fibertel Notificaciones" <${process.env.EMAIL_USER}>`,
                to,
                subject,
                text: body,
                html: `<p>${body}</p>`,
            });

            return true;
        } catch (error) {
            this.logger.error(`[EMAIL-ERROR] ${error.message}`);
            return false;
        }
    }
}