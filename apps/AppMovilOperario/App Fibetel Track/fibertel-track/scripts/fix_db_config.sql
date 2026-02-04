
-- =================================================================================
-- MASTER FIX SCRIPT: CONFIGURACIÓN DE ESQUEMA Y TRIGGERS
-- Ejecutar este script para solucionar el Error 500 y referencias a 'public'
-- =================================================================================

-- 1. Configurar Search Path Global
-- Esto asegura que por defecto se busque en 'cerlum', luego 'public'
ALTER ROLE authenticator SET search_path TO cerlum, public, extensions;
ALTER ROLE authenticated SET search_path TO cerlum, public, extensions;
ALTER ROLE service_role SET search_path TO cerlum, public, extensions;

-- 2. Dar permisos explícitos sobre el esquema cerlum
GRANT USAGE ON SCHEMA cerlum TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA cerlum TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA cerlum TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA cerlum TO anon, authenticated, service_role;

-- 3. ELIMINAR TRIGGERS ROTOS EN AUTH.USERS
-- Muchas veces el starter kit crea triggers que apuntan a tablas 'public' que no existen.
-- Esto causa Error 500 al hacer login/signup.

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- Si existe la función del trigger, reemplazarla por una vacía para evitar errores
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  -- No hacer nada, ya que usamos cerlum.auth_users manual
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Verificar Roles
-- Asegurar que existan los roles básicos
INSERT INTO cerlum.role (name) VALUES ('admin'), ('tecnico'), ('supervisor')
ON CONFLICT (name) DO NOTHING;

-- 5. Crear tabla dummy en public si es necesario (para evitar errores de "table not found")
-- Solo si alguna librería externa insiste en buscar en public
CREATE TABLE IF NOT EXISTS public.dummy_fix (id serial primary key);

-- 6. RE-CREAR FUNCION DE BYPASS (Asegurando schema correcto)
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
SET search_path = cerlum, public, auth, extensions
AS $$
DECLARE
  v_user_id uuid;
  v_role_name text;
  v_status text;
  v_tech_name text;
  v_tech_id uuid;
BEGIN
  -- IMPORTANTE: Usamos alias 'u' para evitar ambigüedad con el parámetro de salida 'id'
  SELECT u.id INTO v_user_id FROM auth.users u WHERE u.email = email_input;
  
  IF v_user_id IS NULL THEN RETURN; END IF;

  SELECT au.status, r.name INTO v_status, v_role_name
  FROM cerlum.auth_users au
  LEFT JOIN cerlum.role r ON au.role_id = r.id
  WHERE au.id = v_user_id;

  IF v_role_name = 'tecnico' THEN
    SELECT t.full_name, t.id INTO v_tech_name, v_tech_id
    FROM cerlum.technicians t WHERE t.user_id = v_user_id;
  END IF;

  RETURN QUERY SELECT v_user_id, email_input, v_role_name, v_status, v_tech_name, v_tech_id;
END;
$$ LANGUAGE plpgsql;

GRANT EXECUTE ON FUNCTION public.get_user_details_by_email TO anon, authenticated, service_role;

SELECT 'CONFIGURACION_DB_CORREGIDA_EXITOSAMENTE' as result;
