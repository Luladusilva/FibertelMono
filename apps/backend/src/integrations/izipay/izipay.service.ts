import { Injectable, Inject, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import axios from 'axios';
import * as crypto from 'crypto';
import { izipayConfig } from './izipay.config';

@Injectable()
export class IzipayService {
  private readonly logger = new Logger(IzipayService.name);

  constructor(
    @Inject(izipayConfig.KEY)
    private readonly config: ConfigType<typeof izipayConfig>,
  ) {}

  /**
   * PASO 1: Generar Token de Seguridad JWT
   * Requerido antes de cualquier operación de pago o consulta.
   */
  async generateSecurityToken(amount: number, orderNumber: string, transactionId: string) {
    try {
      const payload = {
        requestSource: 'ECOMMERCE', //
        merchantCode: this.config.username, // Tu código de comercio
        orderNumber: orderNumber, //
        publicKey: this.config.publicKey, //
        amount: amount.toFixed(2), // Formato "0.00" exigido
      };

      const response = await axios.post(
        `${this.config.apiUrl}/security/v1/Token/Generate`,
        payload,
        {
          headers: {
            transactionId: transactionId, // ID único de transacción
            'Content-Type': 'application/json'
          }
        }
      );

      // Retornamos el token JWT para ser usado en el Paso 2 o en el Frontend
      return response.data.response.token;
    } catch (error) {
      this.logger.error(`Error generando Token de Seguridad: ${error.response?.data?.message || error.message}`);
      throw error;
    }
  }

  /**
   * PASO 2: Crear Sesión de Pago (Para QR / Yape)
   * Usa el token generado en el Paso 1 para autorizar la creación del pago.
   */
  async createPaymentSession(amount: number, orderId: string, customerData: any) {
    try {
      // 1. Primero generamos el token de seguridad necesario para esta transacción
      const transactionId = `TXN-${Date.now()}`; // Generamos un ID único
      const securityToken = await this.generateSecurityToken(amount, orderId, transactionId);

      // 2. Ahora solicitamos el formToken de pago usando el JWT anterior
      const response = await axios.post(
        `${this.config.apiUrl}/v1/Payments/CreatePayment`,
        {
          amount: Math.round(amount * 100), // Izipay V1 sigue usando céntimos
          currency: 'PEN',
          orderId: orderId,
          customer: {
            email: customerData.email,
            reference: customerData.id,
          },
          paymentConfig: {
            paymentMethods: ['IPY_QR_CODE', 'YAPE'], // Solo QR y Yape como pediste
          },
        },
        {
          headers: {
            // Se usa el token generado en el paso anterior para autorizar
            Authorization: `Bearer ${securityToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Error Izipay API: ${error.response?.data?.errorMessage || error.message}`,
      );
      throw error;
    }
  }

  /**
   * VALIDACIÓN: Webhook (IPN)
   * Verifica que la notificación enviada por Izipay no haya sido alterada.
   */
  validateHash(krAnswer: string, hash: string): boolean {
    if (!this.config.sha256Key) {
      this.logger.error('IZIPAY_SHA256_KEY no configurada');
      return false;
    }

    const calculatedHash = crypto
      .createHmac('sha256', this.config.sha256Key)
      .update(krAnswer)
      .digest('hex');

    return calculatedHash === hash;
  }
}