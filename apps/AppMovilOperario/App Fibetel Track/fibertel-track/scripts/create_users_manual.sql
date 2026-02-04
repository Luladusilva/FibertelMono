-- SCRIPT DE CREACIÓN DE USUARIOS SEGUROS (Bypass Triggers)
-- Ejecutar en SQL Editor para crear Supervisor y Técnico

BEGIN;

-- 1. Limpieza preventiva (opcional, para evitar duplicados corruptos)
DELETE FROM auth.users WHERE email IN ('supervisor@fibertel.com', 'tecnico@fibertel.com');

-- 2. Crear SUPERVISOR
DO $$
DECLARE
  v_user_id UUID := extensions.uuid_generate_v4();
  v_role_id UUID;
BEGIN
  -- Obtener ID del rol
  SELECT id INTO v_role_id FROM cerlum.role WHERE name = 'supervisor';
  
  -- Insertar en auth.users (Identidad)
  INSERT INTO auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at, 
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token
  ) VALUES (
    v_user_id, 'authenticated', 'authenticated', 'supervisor@fibertel.com', 
    crypt('123456', gen_salt('bf')), NOW(), 
    '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), ''
  );

  -- Insertar en cerlum.auth_users (Datos de App) - MANUALMENTE para evitar error de trigger
  INSERT INTO cerlum.auth_users (id, role_id, status)
  VALUES (v_user_id, v_role_id, 'active');
END $$;

-- 3. Crear TÉCNICO
DO $$
DECLARE
  v_user_id UUID := extensions.uuid_generate_v4();
  v_role_id UUID;
BEGIN
  -- Obtener ID del rol
  SELECT id INTO v_role_id FROM cerlum.role WHERE name = 'tecnico';
  
  -- Insertar en auth.users
  INSERT INTO auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at, 
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token
  ) VALUES (
    v_user_id, 'authenticated', 'authenticated', 'tecnico@fibertel.com', 
    crypt('123456', gen_salt('bf')), NOW(), 
    '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), ''
  );

  -- Insertar en cerlum.auth_users
  INSERT INTO cerlum.auth_users (id, role_id, status)
  VALUES (v_user_id, v_role_id, 'active');
END $$;

COMMIT;

SELECT 'Usuarios Supervisor y Técnico creados correctamente sin triggers' as resultado;
