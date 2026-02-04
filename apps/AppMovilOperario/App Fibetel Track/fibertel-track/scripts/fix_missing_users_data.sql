-- =================================================================================
-- SCRIPT DE REPARACIÓN DEFINITIVA DE USUARIOS Y ROLES
-- Asegura que Admin, Supervisor y Técnico existan y estén vinculados correctamente.
-- =================================================================================

DO $$
DECLARE
  v_admin_role_id uuid;
  v_supervisor_role_id uuid;
  v_tecnico_role_id uuid;
  
  v_user_id uuid;
  v_email text;
BEGIN
  -- 1. ASEGURAR ROLES EN cerlum.role
  -- -------------------------------------------------------------------------------
  INSERT INTO cerlum.role (name) VALUES ('admin') ON CONFLICT (name) DO NOTHING;
  INSERT INTO cerlum.role (name) VALUES ('supervisor') ON CONFLICT (name) DO NOTHING;
  INSERT INTO cerlum.role (name) VALUES ('tecnico') ON CONFLICT (name) DO NOTHING;

  SELECT id INTO v_admin_role_id FROM cerlum.role WHERE name = 'admin';
  SELECT id INTO v_supervisor_role_id FROM cerlum.role WHERE name = 'supervisor';
  SELECT id INTO v_tecnico_role_id FROM cerlum.role WHERE name = 'tecnico';

  -- 2. REPARAR USUARIO SUPERVISOR
  -- -------------------------------------------------------------------------------
  v_email := 'supervisor@fibertel.com';
  
  -- A. Buscar o crear en auth.users
  SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
  IF v_user_id IS NULL THEN
     v_user_id := gen_random_uuid();
     INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, aud, role)
     VALUES (v_user_id, v_email, '$2a$10$DummyPasswordHashForBypassOnlyXXXX', now(), 'authenticated', 'authenticated');
  END IF;

  -- B. Vincular en cerlum.auth_users
  INSERT INTO cerlum.auth_users (id, role_id, status)
  VALUES (v_user_id, v_supervisor_role_id, 'active')
  ON CONFLICT (id) DO UPDATE SET role_id = v_supervisor_role_id, status = 'active';

  -- 3. REPARAR USUARIO TÉCNICO
  -- -------------------------------------------------------------------------------
  v_email := 'tecnico@fibertel.com';
  
  -- A. Buscar o crear en auth.users
  SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
  IF v_user_id IS NULL THEN
     v_user_id := gen_random_uuid();
     INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, aud, role)
     VALUES (v_user_id, v_email, '$2a$10$DummyPasswordHashForBypassOnlyXXXX', now(), 'authenticated', 'authenticated');
  END IF;

  -- B. Vincular en cerlum.auth_users
  INSERT INTO cerlum.auth_users (id, role_id, status)
  VALUES (v_user_id, v_tecnico_role_id, 'active')
  ON CONFLICT (id) DO UPDATE SET role_id = v_tecnico_role_id, status = 'active';

  -- C. Asegurar perfil en cerlum.technicians
  -- (Solo insertar si no existe registro para este user_id)
  IF NOT EXISTS (SELECT 1 FROM cerlum.technicians WHERE user_id = v_user_id) THEN
      INSERT INTO cerlum.technicians (user_id, full_name, status, email, zone)
      VALUES (v_user_id, 'Técnico Principal', 'active', v_email, 'Norte');
  END IF;

  -- 4. REPARAR USUARIO ADMIN
  -- -------------------------------------------------------------------------------
  v_email := 'admin@fibertel.com';
  
  -- A. Buscar o crear en auth.users
  SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
  IF v_user_id IS NULL THEN
     v_user_id := gen_random_uuid();
     INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, aud, role)
     VALUES (v_user_id, v_email, '$2a$10$DummyPasswordHashForBypassOnlyXXXX', now(), 'authenticated', 'authenticated');
  END IF;

  -- B. Vincular en cerlum.auth_users
  INSERT INTO cerlum.auth_users (id, role_id, status)
  VALUES (v_user_id, v_admin_role_id, 'active')
  ON CONFLICT (id) DO UPDATE SET role_id = v_admin_role_id, status = 'active';

END $$;

-- 5. ACTUALIZAR FUNCIÓN DE BYPASS (Versión más robusta con LEFT JOIN)
-- -------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_details_by_email(email_input text)
RETURNS TABLE (
  id uuid,
  email text,
  role_name text,
  status text,
  technician_name text,
  technician_id uuid
) 
SECURITY DEFINER
SET search_path = public, cerlum, auth, extensions
AS $$
DECLARE
  v_user_id uuid;
  v_role_name text;
  v_status text;
  v_tech_name text;
  v_tech_id uuid;
BEGIN
  -- 1. Buscar ID en auth.users
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = email_input;

  IF v_user_id IS NULL THEN
      RETURN;
  END IF;

  -- 2. Buscar Rol y Estado (LEFT JOIN para evitar que falle si falta rol)
  SELECT 
    au.status, 
    COALESCE(r.name, 'tecnico') -- Fallback a tecnico si no tiene rol asignado
  INTO 
    v_status, 
    v_role_name
  FROM cerlum.auth_users au
  LEFT JOIN cerlum.role r ON au.role_id = r.id
  WHERE au.id = v_user_id;

  -- Si no existe en cerlum.auth_users, v_status será NULL.
  IF v_status IS NULL THEN
     v_status := 'active';
     v_role_name := 'tecnico'; -- Asumir técnico por defecto para permitir login y ver error en app si es necesario
  END IF;

  -- 3. Si es técnico, buscar su nombre
  IF v_role_name = 'tecnico' THEN
    SELECT full_name, id INTO v_tech_name, v_tech_id
    FROM cerlum.technicians
    WHERE user_id = v_user_id
    LIMIT 1; -- Asegurar que solo devuelve 1 fila
  END IF;

  RETURN QUERY SELECT 
    v_user_id, 
    email_input, 
    v_role_name, 
    v_status, 
    v_tech_name, 
    v_tech_id;
END;
$$ LANGUAGE plpgsql;

SELECT 'USUARIOS_Y_ROLES_REPARADOS_EXITOSAMENTE' as status;
