-- =================================================================================
-- SCRIPT DE UNIFICACIÓN DE ROLES Y REPARACIÓN DE LOGIN (TODOS LOS ROLES)
-- Soluciona conflictos entre Admin, Supervisor y Técnico.
-- =================================================================================

-- 1. Asegurar tabla cerlum.role (Singular, según basededatos)
CREATE TABLE IF NOT EXISTS cerlum.role (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  CONSTRAINT role_pkey PRIMARY KEY (id)
);

-- 2. Asegurar que existan los 3 roles básicos con sus IDs correctos
DO $$
DECLARE
  v_admin_role_id uuid;
  v_supervisor_role_id uuid;
  v_tecnico_role_id uuid;
BEGIN
  -- Insertar si no existen
  INSERT INTO cerlum.role (name) VALUES ('admin') ON CONFLICT (name) DO NOTHING;
  INSERT INTO cerlum.role (name) VALUES ('supervisor') ON CONFLICT (name) DO NOTHING;
  INSERT INTO cerlum.role (name) VALUES ('tecnico') ON CONFLICT (name) DO NOTHING;

  -- Obtener IDs actuales
  SELECT id INTO v_admin_role_id FROM cerlum.role WHERE name = 'admin';
  SELECT id INTO v_supervisor_role_id FROM cerlum.role WHERE name = 'supervisor';
  SELECT id INTO v_tecnico_role_id FROM cerlum.role WHERE name = 'tecnico';

  -- 3. REPARACIÓN DE USUARIOS EXISTENTES
  -- Actualizamos los usuarios basándonos en sus emails para asignarles el rol correcto
  -- Esto repara la desconexión causada por el cambio de tabla de roles.

  -- A. Reparar Admins (emails que contienen 'admin')
  UPDATE cerlum.auth_users au
  SET role_id = v_admin_role_id
  FROM auth.users u
  WHERE au.id = u.id 
  AND (u.email ILIKE '%admin%');

  -- B. Reparar Supervisores (emails que contienen 'supervisor')
  UPDATE cerlum.auth_users au
  SET role_id = v_supervisor_role_id
  FROM auth.users u
  WHERE au.id = u.id 
  AND (u.email ILIKE '%supervisor%');

  -- C. Reparar Técnicos (emails que contienen 'tecnico', 'tech' o 'operario')
  UPDATE cerlum.auth_users au
  SET role_id = v_tecnico_role_id
  FROM auth.users u
  WHERE au.id = u.id 
  AND (u.email ILIKE '%tecnico%' OR u.email ILIKE '%tech%' OR u.email ILIKE '%operario%');

  -- D. Fallback de seguridad: Si hay usuarios en cerlum.auth_users con role_id inválido (no existe en cerlum.role),
  -- asignarlos por defecto a 'tecnico' para que no pierdan acceso.
  UPDATE cerlum.auth_users
  SET role_id = v_tecnico_role_id
  WHERE role_id NOT IN (SELECT id FROM cerlum.role);

END $$;

-- 4. Asegurar función de Bypass robusta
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

  -- 2. Buscar Rol y Estado
  SELECT 
    au.status, 
    r.name 
  INTO 
    v_status, 
    v_role_name
  FROM cerlum.auth_users au
  JOIN cerlum.role r ON au.role_id = r.id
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

SELECT 'ROLES_AND_USERS_UNIFIED_SUCCESSFULLY' as status;
