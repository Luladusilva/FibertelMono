
-- =================================================================================
-- SCRIPT DE BYPASS DE LOGIN (SOLUCIÓN DE EMERGENCIA)
-- Permite iniciar sesión solo verificando el email, sin validar contraseña.
-- Útil cuando el servidor de Auth falla (Error 500).
-- =================================================================================

-- 1. Función para buscar usuario por email (Accede a auth.users y cerlum.auth_users)
CREATE OR REPLACE FUNCTION public.get_user_details_by_email(email_input text)
RETURNS TABLE (
  id uuid,
  email text,
  role_name text,
  status text,
  technician_name text,
  technician_id uuid
) 
SECURITY DEFINER -- ¡IMPORTANTE! Permite leer auth.users
SET search_path = public, cerlum, auth, extensions
AS $$
DECLARE
  v_user_id uuid;
  v_role_name text;
  v_status text;
  v_tech_name text;
  v_tech_id uuid;
BEGIN
  -- 1. Buscar ID en la tabla real de usuarios (auth.users)
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = email_input;

  -- Si no existe, intentar buscar en cerlum.technicians (por si acaso)
  IF v_user_id IS NULL THEN
      RETURN;
  END IF;

  -- 2. Buscar Rol y Estado en cerlum.auth_users
  SELECT 
    au.status, 
    r.name 
  INTO 
    v_status, 
    v_role_name
  FROM cerlum.auth_users au
  LEFT JOIN cerlum.roles r ON au.role_id = r.id
  WHERE au.id = v_user_id;

  -- 3. Si es técnico, buscar su nombre
  IF v_role_name = 'tecnico' THEN
    SELECT full_name, id INTO v_tech_name, v_tech_id
    FROM cerlum.technicians
    WHERE user_id = v_user_id;
  END IF;

  -- Devolver resultados
  RETURN QUERY SELECT 
    v_user_id, 
    email_input, 
    v_role_name, 
    v_status, 
    v_tech_name, 
    v_tech_id;
END;
$$ LANGUAGE plpgsql;

-- 2. Dar permisos para que la App pueda llamar a esta función
GRANT EXECUTE ON FUNCTION public.get_user_details_by_email TO anon, authenticated, service_role;

SELECT 'FUNCION_BYPASS_CREADA_EXITOSAMENTE' as estado;
