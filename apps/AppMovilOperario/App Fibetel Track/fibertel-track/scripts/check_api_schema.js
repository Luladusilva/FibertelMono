const { createClient } = require('@supabase/supabase-js');

// Configuración
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://kbmopsthoofpfvilswwp.supabase.co';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtibW9wc3Rob29mcGZ2aWxzd3dwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk1MjU1MTMsImV4cCI6MjA4NTEwMTUxM30.50ehYvkzcL0IcuK4HfwGHxXHoq_--rkQobJMkcQvejY';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function checkApiConfig() {
  console.log('--- VERIFICACIÓN DE CONFIGURACIÓN DE API (EXPOSED SCHEMAS) ---');
  
  // Intentamos leer una tabla del esquema 'cerlum'
  // Si esto falla con "relation not found" o "schema not found", 
  // significa que NO has expuesto el esquema en el Dashboard.
  
  console.log('Intentando leer cerlum.role...');
  
  const { data, error } = await supabase
    .schema('cerlum')
    .from('role')
    .select('*')
    .limit(1);

  if (error) {
    console.error('\n[X] ERROR DE API DETECTADO:');
    console.error('Mensaje:', error.message);
    console.error('Detalles:', error.details || error.hint || 'Sin detalles adicionales');
    console.error('Código:', error.code);
    
    if (error.code === 'PGRST106' || error.message.includes('schema') || error.message.includes('relation')) {
      console.log('\n!!! DIAGNÓSTICO: EL ESQUEMA "cerlum" NO ESTÁ EXPUESTO EN LA API !!!');
      console.log('SOLUCIÓN:');
      console.log('1. Ve a Supabase Dashboard -> Settings -> API');
      console.log('2. Busca "Exposed schemas"');
      console.log('3. Asegúrate de que diga "public, cerlum" (agrega cerlum si falta)');
    }
  } else {
    console.log('\n[OK] El esquema "cerlum" es accesible desde la API.');
    console.log('Datos recibidos:', data);
    console.log('Si esto funciona pero el login falla, el problema es EXCLUSIVAMENTE de triggers de Auth.');
  }
}

checkApiConfig();
