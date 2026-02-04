const { createClient } = require('@supabase/supabase-js');

// Configuración
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://kbmopsthoofpfvilswwp.supabase.co';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtibW9wc3Rob29mcGZ2aWxzd3dwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk1MjU1MTMsImV4cCI6MjA4NTEwMTUxM30.50ehYvkzcL0IcuK4HfwGHxXHoq_--rkQobJMkcQvejY';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function advancedDiagnosis() {
  console.log('--- DIAGNÓSTICO AVANZADO DE LOGIN ---');
  
  // 1. Prueba de Login
  console.log('\n1. Intentando Login como admin@fibertel.com...');
  const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
    email: 'admin@fibertel.com',
    password: '123456'
  });

  if (loginError) {
    console.error('[X] LOGIN FALLÓ:', loginError.message);
    console.error('Status:', loginError.status);
    
    // 2. Si falla login, probamos SignUp para ver si la escritura en auth.users funciona
    console.log('\n2. Probando registro de usuario temporal (SignUp Test)...');
    const testEmail = `test_${Date.now()}@fibertel.com`;
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: testEmail,
      password: 'password123'
    });
    
    if (signUpError) {
      console.error('[X] SIGNUP FALLÓ:', signUpError.message);
      console.log('-> CONCLUSIÓN: El sistema de Auth está totalmente bloqueado (posiblemente triggers o permisos de escritura).');
    } else {
      console.log('[OK] SIGNUP EXITOSO. Usuario creado:', testEmail);
      console.log('-> CONCLUSIÓN: La escritura funciona. El problema es ESPECÍFICO del usuario admin o del proceso de login.');
    }
  } else {
    console.log('[OK] LOGIN EXITOSO!');
    console.log('Usuario:', loginData.user.email);
    console.log('ID:', loginData.user.id);
  }
}

advancedDiagnosis();
