-- =================================================================================
-- SCRIPT DE REPARACIÓN DE LOGIN ADMIN (Alineado con basededatos)
-- 1. Asegura que exista la tabla cerlum.role (singular) y los roles básicos.
-- 2. Asegura que exista el usuario admin en auth.users (con password dummy para bypass).
-- 3. Asegura que exista el usuario admin en cerlum.auth_users.
-- 4. Actualiza la función de bypass para usar la tabla correcta (cerlum.role).
-- =================================================================================

-- 1. Asegurar tabla cerlum.role (según basededatos)
CREATE TABLE IF NOT EXISTS cerlum.role (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  CONSTRAINT role_pkey PRIMARY KEY (id)
);

-- 2. Insertar roles básicos si no existen
INSERT INTO cerlum.role (name) VALUES ('admin') ON CONFLICT (name) DO NOTHING;
INSERT INTO cerlum.role (name) VALUES ('supervisor') ON CONFLICT (name) DO NOTHING;
INSERT INTO cerlum.role (name) VALUES ('tecnico') ON CONFLICT (name) DO NOTHING;

-- 3. Actualizar función de bypass para usar cerlum.role (singular)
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

  -- 2. Buscar Rol y Estado en cerlum.auth_users + cerlum.role
  SELECT 
    au.status, 
    r.name 
  INTO 
    v_status, 
    v_role_name
  FROM cerlum.auth_users au
  LEFT JOIN cerlum.role r ON au.role_id = r.id  -- CORREGIDO: cerlum.role (singular)
  WHERE au.id = v_user_id;

  -- 3. Si es técnico, buscar su nombre
  IF v_role_name = 'tecnico' THEN
    SELECT full_name, id INTO v_tech_name, v_tech_id
    FROM cerlum.technicians
    WHERE user_id = v_user_id;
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

-- 4. Crear usuario ADMIN si no existe
DO $$
DECLARE
  v_admin_id uuid;
  v_role_id uuid;
BEGIN
  -- Buscar o crear ID para el usuario admin
  SELECT id INTO v_admin_id FROM auth.users WHERE email = 'admin@fibertel.com';
  
  IF v_admin_id IS NULL THEN
    v_admin_id := gen_random_uuid();
    -- Insertar en auth.users con password dummy (el bypass lo ignorará)
    INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, aud, role)
    VALUES (
      v_admin_id, 
      'admin@fibertel.com', 
      '$2a$10$DummyPasswordHashForBypassOnlyXXXX', -- Password inválido, forzará uso del bypass
      now(), 
      'authenticated', 
      'authenticated'
    );
  END IF;

  -- Obtener ID del rol admin
  SELECT id INTO v_role_id FROM cerlum.role WHERE name = 'admin';

  -- Asegurar entrada en cerlum.auth_users
  INSERT INTO cerlum.auth_users (id, role_id, status)
  VALUES (v_admin_id, v_role_id, 'active')
  ON CONFLICT (id) DO UPDATE 
  SET role_id = v_role_id, status = 'active';

END $$;

SELECT 'ADMIN_REPAIRED_SUCCESSFULLY' as status;
