-- =================================================================================
-- SCRIPT DE SINCRONIZACIÓN MASIVA DE USUARIOS
-- "Ojo yo quiero iniciar sesion con todos los usuarios q haya"
-- Este script recorre TODOS los usuarios registrados en Supabase Auth y se asegura
-- de que tengan su perfil creado en el esquema cerlum para que puedan entrar.
-- =================================================================================

DO $$
DECLARE
  v_count_auth integer := 0;
  v_count_tech integer := 0;
BEGIN

  -- 1. Asegurar roles básicos
  INSERT INTO cerlum.role (name) VALUES ('admin') ON CONFLICT (name) DO NOTHING;
  INSERT INTO cerlum.role (name) VALUES ('supervisor') ON CONFLICT (name) DO NOTHING;
  INSERT INTO cerlum.role (name) VALUES ('tecnico') ON CONFLICT (name) DO NOTHING;

  -- 2. Sincronizar cerlum.auth_users (Para todos los usuarios de auth.users)
  -- -------------------------------------------------------------------------
  -- Si el usuario ya existe en auth.users pero no en cerlum.auth_users, lo creamos.
  -- Asignamos rol basado en el email, o 'tecnico' por defecto.
  
  INSERT INTO cerlum.auth_users (id, role_id, status)
  SELECT 
    u.id, 
    CASE 
      WHEN u.email ILIKE '%admin%' THEN (SELECT id FROM cerlum.role WHERE name = 'admin')
      WHEN u.email ILIKE '%supervisor%' THEN (SELECT id FROM cerlum.role WHERE name = 'supervisor')
      ELSE (SELECT id FROM cerlum.role WHERE name = 'tecnico')
    END,
    'active'
  FROM auth.users u
  ON CONFLICT (id) DO NOTHING;
  
  GET DIAGNOSTICS v_count_auth = ROW_COUNT;

  -- 3. Sincronizar cerlum.technicians (Solo para usuarios con rol 'tecnico')
  -- -------------------------------------------------------------------------
  -- Si es técnico y no tiene perfil en cerlum.technicians, la app fallará.
  -- Creamos un perfil automático.
  
  INSERT INTO cerlum.technicians (user_id, full_name, email, status, zone)
  SELECT 
    au.id, 
    COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)), -- Nombre desde metadata o email
    u.email,
    'active',
    'General'
  FROM cerlum.auth_users au
  JOIN cerlum.role r ON au.role_id = r.id
  JOIN auth.users u ON au.id = u.id
  WHERE r.name = 'tecnico'
  AND NOT EXISTS (SELECT 1 FROM cerlum.technicians t WHERE t.user_id = au.id);
  
  GET DIAGNOSTICS v_count_tech = ROW_COUNT;

  -- 4. Reporte
  RAISE NOTICE 'Sincronización completada.';
  RAISE NOTICE 'Usuarios vinculados a cerlum.auth_users: %', v_count_auth;
  RAISE NOTICE 'Perfiles de técnicos creados: %', v_count_tech;

END $$;

SELECT 'SYNC_COMPLETE' as status;
