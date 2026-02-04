const { createClient } = require('@supabase/supabase-js');

// --- ZONA DE CONFIGURACIÓN ---
// Si el script no lee tu .env automáticamente, pega tus credenciales aquí:
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://kbmopsthoofpfvilswwp.supabase.co';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtibW9wc3Rob29mcGZ2aWxzd3dwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk1MjU1MTMsImV4cCI6MjA4NTEwMTUxM30.50ehYvkzcL0IcuK4HfwGHxXHoq_--rkQobJMkcQvejY';
// -----------------------------

console.log('--- DIAGNÓSTICO DE CONEXIÓN SUPABASE ---');
console.log(`URL Configurada: ${SUPABASE_URL}`);
console.log(`Key Configurada: ${SUPABASE_KEY.substring(0, 10)}...`);

if (SUPABASE_URL === 'TU_SUPABASE_URL_AQUI' || SUPABASE_KEY === 'TU_SUPABASE_ANON_KEY_AQUI') {
  console.error('\n[ERROR] Por favor edita este archivo (scripts/verify_connection.js) y pon tus credenciales reales en la ZONA DE CONFIGURACIÓN.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function testConnection() {
  try {
    console.log('\n1. Probando conexión básica (Health Check)...');
    // Intentamos leer algo público o simple. auth.getSession no requiere base de datos.
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('[FALLÓ] Error conectando a Auth:', sessionError.message);
      console.log('-> Posible causa: URL incorrecta o API Key inválida.');
      return;
    }
    console.log('[OK] Conexión a Auth exitosa.');

    console.log('\n2. Probando Login con usuario admin (admin@fibertel.com)...');
    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
      email: 'admin@fibertel.com',
      password: '123456'
    });

    if (loginError) {
      console.error('[FALLÓ] Login rechazado:', loginError.message);
      if (loginError.message.includes('Invalid login credentials')) {
        console.log('-> Causa: La conexión funciona, pero el usuario o contraseña son incorrectos.');
      } else if (loginError.status === 500) {
        console.log('-> Causa: Error interno (Database Error / Triggers). La conexión es correcta, pero la DB falla.');
      }
    } else {
      console.log('[OK] ¡Login Exitoso! Credenciales correctas y base de datos respondiendo.');
      console.log('User ID:', loginData.user.id);
    }

  } catch (err) {
    console.error('[ERROR CRÍTICO]', err);
  }
}

testConnection();
