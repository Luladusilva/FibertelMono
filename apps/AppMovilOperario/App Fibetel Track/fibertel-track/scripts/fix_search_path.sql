-- Script CRÍTICO para arreglar el "Path" de Supabase
-- A menudo el Error 500 ocurre porque Supabase no encuentra la carpeta "extensions" donde están las herramientas de contraseña.

-- 1. Asegurar que el rol 'authenticator' (el que usa la App) pueda ver las extensiones y tu esquema
ALTER ROLE authenticator SET search_path = public, extensions, cerlum;

-- 2. Asegurar que el rol 'service_role' (backend) también pueda
ALTER ROLE service_role SET search_path = public, extensions, cerlum;

-- 3. Asegurar que 'postgres' (tú) también
ALTER ROLE postgres SET search_path = public, extensions, cerlum;

-- 4. Re-otorgar permisos explícitos sobre pgcrypto a todos
GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA extensions TO postgres, anon, authenticated, service_role;

-- 5. Verificar configuración
SELECT rolname, rolconfig 
FROM pg_roles 
WHERE rolname IN ('authenticator', 'service_role', 'postgres');
