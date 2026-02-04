-- Script de CORRECCIÓN DE PERMISOS y PRUEBA DE LOGIN MANUAL
-- Este script hace 3 cosas:
-- 1. Asegura que la extensión pgcrypto sea accesible por TODOS (evita error 500 por permisos).
-- 2. Crea una función "check_password" para probar si tu usuario y contraseña son válidos DIRECTAMENTE en la base de datos.
-- 3. Verifica el usuario admin.

-- PASO 1: Arreglar permisos de extensiones (Causa común de error 500)
CREATE SCHEMA IF NOT EXISTS extensions;
GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role, dashboard_user;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA extensions TO postgres, anon, authenticated, service_role, dashboard_user;

-- Asegurar que pgcrypto esté ahí
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;

-- PASO 2: Crear función de diagnóstico de contraseña
-- Esta función nos dirá si la contraseña '123456' es correcta para el usuario.
CREATE OR REPLACE FUNCTION public.check_admin_password()
RETURNS TABLE(email text, password_correct boolean) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    au.email::text,
    (au.encrypted_password = crypt('123456', au.encrypted_password)) as password_correct
  FROM auth.users au
  WHERE au.email = 'admin@fibertel.com';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- PASO 3: Ejecutar la prueba inmediatamente
SELECT * FROM public.check_admin_password();

-- GUÍA DE RESULTADOS:
-- Si sale (admin@fibertel.com, true) -> La base de datos está PERFECTA. El error es de configuración de Supabase.
-- Si sale (admin@fibertel.com, false) -> La contraseña está mal generada.
-- Si da error -> Faltan permisos profundos.
