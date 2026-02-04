-- =================================================================================
-- SCRIPT CORRECCIÓN RPC (AMBIGÜEDAD DE COLUMNA ID) Y SINCRONIZACIÓN
-- Soluciona el error: "column reference "id" is ambiguous"
-- =================================================================================

-- 1. CORREGIR LA FUNCIÓN RPC
-- Usamos alias explícitos (u.id, t.id) para que Postgres no confunda la columna
-- con el parámetro de salida "id".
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
  -- 1. Buscar ID en auth.users (Usando alias u)
  SELECT u.id INTO v_user_id
  FROM auth.users u
  WHERE u.email = email_input;

  IF v_user_id IS NULL THEN
      RETURN;
  END IF;

  -- 2. Buscar Rol y Estado
  SELECT 
    au.status, 
    COALESCE(r.name, 'tecnico') 
  INTO 
    v_status, 
    v_role_name
  FROM cerlum.auth_users au
  LEFT JOIN cerlum.role r ON au.role_id = r.id
  WHERE au.id = v_user_id;

  IF v_status IS NULL THEN
     v_status := 'active';
     v_role_name := 'tecnico';
  END IF;

  -- 3. Si es técnico, buscar su nombre (Usando alias t)
  IF v_role_name = 'tecnico' THEN
    SELECT t.full_name, t.id INTO v_tech_name, v_tech_id
    FROM cerlum.technicians t
    WHERE t.user_id = v_user_id
    LIMIT 1;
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

GRANT EXECUTE ON FUNCTION public.get_user_details_by_email TO anon, authenticated, service_role;


-- 2. EJECUTAR SINCRONIZACIÓN MASIVA (Asegurar que todos funcionen)
-- =================================================================================

DO $$
DECLARE
  v_count_auth integer := 0;
  v_count_tech integer := 0;
BEGIN

  -- A. Asegurar roles básicos
  INSERT INTO cerlum.role (name) VALUES ('admin') ON CONFLICT (name) DO NOTHING;
  INSERT INTO cerlum.role (name) VALUES ('supervisor') ON CONFLICT (name) DO NOTHING;
  INSERT INTO cerlum.role (name) VALUES ('tecnico') ON CONFLICT (name) DO NOTHING;

  -- B. Sincronizar cerlum.auth_users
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

  -- C. Sincronizar cerlum.technicians
  INSERT INTO cerlum.technicians (user_id, full_name, email, status, zone)
  SELECT 
    au.id, 
    COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
    u.email,
    'active',
    'General'
  FROM cerlum.auth_users au
  JOIN cerlum.role r ON au.role_id = r.id
  JOIN auth.users u ON au.id = u.id
  WHERE r.name = 'tecnico'
  AND NOT EXISTS (SELECT 1 FROM cerlum.technicians t WHERE t.user_id = au.id);
  
  GET DIAGNOSTICS v_count_tech = ROW_COUNT;

  RAISE NOTICE 'Fix completado. RPC reparado y % usuarios sincronizados.', v_count_auth;

END $$;

SELECT 'FIX_RPC_AND_SYNC_SUCCESSFUL' as status;
