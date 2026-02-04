import { registerAs } from '@nestjs/config';

/**
 * CONFIGURACIÓN DE INTEGRACIÓN UISP
 * Mapea las variables de entorno a un objeto estructurado.
 */
export default registerAs('uisp', () => ({
  // Si no está en el .env, será undefined y el servicio dará error (lo cual es más seguro)
  url: process.env.UISP_URL, 
  apiKey: process.env.UISP_API_KEY,
  mode: process.env.UISP_MODE || 'development', 
  timeout: parseInt(process.env.UISP_TIMEOUT as string, 10) || 10000,
}));