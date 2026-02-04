import { registerAs } from '@nestjs/config';

export const izipayConfig = registerAs('izipay', () => ({
  // URL base para API REST
  apiUrl: process.env.IZIPAY_API_URL || 'https://api.micuentaweb.pagoefectivo.pe',
  // El usuario suele ser el código de tienda (8 dígitos)
  username: process.env.IZIPAY_USERNAME,
  // La contraseña de Web Service (diferente a la de VADS)
  password: process.env.IZIPAY_PASSWORD,
  // Clave pública para el cliente (JS)
  publicKey: process.env.IZIPAY_PUBLIC_KEY,
  // Clave SHA256 para validar el Webhook (IPN)
  sha256Key: process.env.IZIPAY_SHA256_KEY,
}));

export type IzipayConfig = typeof izipayConfig;