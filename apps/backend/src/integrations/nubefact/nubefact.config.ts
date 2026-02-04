import { registerAs } from '@nestjs/config';

export const nubefactConfig = registerAs('nubefact', () => ({
  apiUrl: process.env.NUBEFACT_API_URL, 
  token: process.env.NUBEFACT_TOKEN,
}));

export type NubefactConfig = typeof nubefactConfig;