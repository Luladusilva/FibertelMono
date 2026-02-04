-- Script de EMERGENCIA para arreglar el error 500 en Login
-- Este script elimina los triggers automáticos que suelen fallar al crear usuarios o iniciar sesión.

-- 1. Eliminar triggers conocidos en auth.users que suelen causar conflictos
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
DROP TRIGGER IF EXISTS handle_new_user_trigger ON auth.users;

-- 2. Eliminar funciones asociadas a esos triggers (si existen)
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.on_auth_user_created() CASCADE;
DROP FUNCTION IF EXISTS cerlum.handle_new_user() CASCADE;

-- 3. Asegurar permisos en el esquema cerlum para que la app pueda leer su perfil
GRANT USAGE ON SCHEMA cerlum TO authenticated, anon, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA cerlum TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA cerlum TO authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA cerlum TO authenticated, service_role;

-- 4. Confirmación
SELECT 'Triggers eliminados y permisos actualizados. Intenta hacer login de nuevo.' as result;
