-- =================================================================================
-- SCRIPT DE CREACIÓN DE USUARIOS DE PRUEBA PARA PRESENTACIÓN
-- Genera usuarios en auth.users y los sincroniza con el esquema cerlum
-- Password por defecto para todos: 123456
-- =================================================================================

-- Asegurar extensión para contraseñas
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  v_admin_id uuid := gen_random_uuid();
  v_supervisor_id uuid := gen_random_uuid();
  v_tecnico_id uuid := gen_random_uuid();
  v_password_hash text := crypt('123456', gen_salt('bf'));
BEGIN

  -- 1. CREAR USUARIO ADMIN (si no existe)
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@cerlum.com') THEN
    INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
    VALUES (
      v_admin_id, 
      'admin@cerlum.com', 
      v_password_hash, 
      now(), 
      '{"provider":"email","providers":["email"]}', 
      '{"full_name":"Administrador Cerlum"}', 
      'authenticated', 
      'authenticated'
    );
  END IF;

  -- 2. CREAR USUARIO SUPERVISOR (si no existe)
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'supervisor@cerlum.com') THEN
    INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
    VALUES (
      v_supervisor_id, 
      'supervisor@cerlum.com', 
      v_password_hash, 
      now(), 
      '{"provider":"email","providers":["email"]}', 
      '{"full_name":"Supervisor de Campo"}', 
      'authenticated', 
      'authenticated'
    );
  END IF;

  -- 3. CREAR USUARIO TECNICO (si no existe)
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'tecnico@cerlum.com') THEN
    INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
    VALUES (
      v_tecnico_id, 
      'tecnico@cerlum.com', 
      v_password_hash, 
      now(), 
      '{"provider":"email","providers":["email"]}', 
      '{"full_name":"Tecnico Instalador"}', 
      'authenticated', 
      'authenticated'
    );
  END IF;

  -- 4. ASEGURAR QUE LOS ROLES EXISTAN
  INSERT INTO cerlum.role (name) VALUES ('admin'), ('supervisor'), ('tecnico') ON CONFLICT (name) DO NOTHING;

  -- 5. SINCRONIZAR CON cerlum.auth_users (Asignar roles)
  -- Admin
  INSERT INTO cerlum.auth_users (id, role_id, status)
  SELECT id, (SELECT id FROM cerlum.role WHERE name = 'admin'), 'active'
  FROM auth.users WHERE email = 'admin@cerlum.com'
  ON CONFLICT (id) DO UPDATE SET role_id = (SELECT id FROM cerlum.role WHERE name = 'admin');

  -- Supervisor
  INSERT INTO cerlum.auth_users (id, role_id, status)
  SELECT id, (SELECT id FROM cerlum.role WHERE name = 'supervisor'), 'active'
  FROM auth.users WHERE email = 'supervisor@cerlum.com'
  ON CONFLICT (id) DO UPDATE SET role_id = (SELECT id FROM cerlum.role WHERE name = 'supervisor');

  -- Tecnico
  INSERT INTO cerlum.auth_users (id, role_id, status)
  SELECT id, (SELECT id FROM cerlum.role WHERE name = 'tecnico'), 'active'
  FROM auth.users WHERE email = 'tecnico@cerlum.com'
  ON CONFLICT (id) DO UPDATE SET role_id = (SELECT id FROM cerlum.role WHERE name = 'tecnico');

  -- 6. SINCRONIZAR CON cerlum.technicians (Solo para el técnico)
  IF NOT EXISTS (SELECT 1 FROM cerlum.technicians WHERE email = 'tecnico@cerlum.com') THEN
    INSERT INTO cerlum.technicians (user_id, full_name, email, status, zone)
    SELECT id, 'Tecnico de Pruebas', 'tecnico@cerlum.com', 'active', 'Zona Central'
    FROM auth.users WHERE email = 'tecnico@cerlum.com';
  END IF;

END $$;

-- Verificar resultados
SELECT u.email, r.name as role, au.status
FROM auth.users u
JOIN cerlum.auth_users au ON u.id = au.id
JOIN cerlum.role r ON au.role_id = r.id
WHERE u.email IN ('admin@cerlum.com', 'supervisor@cerlum.com', 'tecnico@cerlum.com');
