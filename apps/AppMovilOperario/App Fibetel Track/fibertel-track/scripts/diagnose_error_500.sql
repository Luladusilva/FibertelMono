-- Script de Diagnóstico para revelar la causa exacta del Error 500
-- Ejecuta esto en el SQL Editor de Supabase y mira la pestaña "Results" o "Messages"

DO $$
DECLARE
  v_user_id uuid := gen_random_uuid();
BEGIN
  -- Intentamos crear un usuario manualmente para ver qué trigger explota
  RAISE NOTICE 'Intentando crear usuario de prueba...';
  
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_user_id,
    'authenticated',
    'authenticated',
    'test_diagnostico@fibertel.com',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"provider": "email", "providers": ["email"]}',
    '{}',
    now(),
    now()
  );

  RAISE NOTICE '¡ÉXITO! El usuario se creó sin error. El problema NO está en la base de datos.';
  
  -- Limpiamos el usuario de prueba
  DELETE FROM auth.users WHERE id = v_user_id;

EXCEPTION WHEN OTHERS THEN
  -- Si algo falla, esto nos dirá EXACTAMENTE qué fue
  RAISE NOTICE '---------------------------------------------------';
  RAISE NOTICE 'ERROR DETECTADO: %', SQLERRM;
  RAISE NOTICE 'CÓDIGO DE ERROR: %', SQLSTATE;
  RAISE NOTICE 'CONTEXTO: %', SQLCONTEXT; -- Esto nos dirá qué función/trigger falló
  RAISE NOTICE '---------------------------------------------------';
END;
$$;
