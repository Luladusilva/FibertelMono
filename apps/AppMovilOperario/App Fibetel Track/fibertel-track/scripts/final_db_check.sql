-- DIAGNÓSTICO DE SALUD INTERNA DE LA BASE DE DATOS
-- Ejecutar en SQL Editor para ver si el problema es la DB o la Configuración de API

BEGIN;

-- 1. Intentar forzar la recarga de la configuración de la API (PostgREST)
-- Esto ayuda si cambiaste permisos y la API no se enteró
NOTIFY pgrst, 'reload config';

-- 2. Prueba de Inserción en Auth (Simula un registro/login interno)
DO $$
DECLARE
  v_test_id UUID := extensions.uuid_generate_v4();
BEGIN
  -- Intentamos insertar un usuario mínimo para ver si salta algún error oculto
  INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
  VALUES (
    v_test_id, 
    'authenticated', 
    'authenticated', 
    'test_diagnosis_' || v_test_id || '@test.com', 
    'password123', 
    NOW(), 
    NOW(), 
    NOW()
  );
  
  RAISE NOTICE 'PRUEBA 1: Inserción en auth.users -> EXITOSA (La DB está sana)';
  
  -- Limpieza
  DELETE FROM auth.users WHERE id = v_test_id;

EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'PRUEBA 1: Inserción en auth.users -> FALLÓ';
  RAISE NOTICE 'DETALLE DEL ERROR: % (Código: %)', SQLERRM, SQLSTATE;
END $$;

-- 3. Prueba de Acceso a Esquema Cerlum
DO $$
DECLARE
  v_count INT;
BEGIN
  SELECT count(*) INTO v_count FROM cerlum.role;
  RAISE NOTICE 'PRUEBA 2: Lectura de cerlum.role -> EXITOSA (Tablas accesibles)';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'PRUEBA 2: Lectura de cerlum.role -> FALLÓ';
  RAISE NOTICE 'DETALLE DEL ERROR: %', SQLERRM;
END $$;

COMMIT;
