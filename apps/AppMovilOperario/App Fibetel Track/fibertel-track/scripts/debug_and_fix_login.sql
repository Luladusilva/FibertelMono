-- SCRIPT DE LIMPIEZA TOTAL DE TRIGGERS Y DIAGNÓSTICO
-- Ejecutar en Supabase SQL Editor

BEGIN;

-- 1. ELIMINAR TODOS LOS TRIGGERS DE AUTH.USERS
-- Esto borrará cualquier automatización que esté fallando al crear/loguear usuarios
DO $$
DECLARE
    _sql text;
BEGIN
    FOR _sql IN
        SELECT 'DROP TRIGGER IF EXISTS ' || quote_ident(trigger_name) || ' ON auth.users CASCADE;'
        FROM information_schema.triggers
        WHERE event_object_schema = 'auth' AND event_object_table = 'users'
    LOOP
        EXECUTE _sql;
    END LOOP;
END $$;

-- 2. ELIMINAR FUNCIONES PROBLEMÁTICAS COMUNES
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.handle_user_update() CASCADE;
DROP FUNCTION IF EXISTS cerlum.handle_new_user() CASCADE;

-- 3. FORZAR SEARCH PATH (SOLUCIÓN PARA "Database error querying schema")
-- Esto asegura que Supabase encuentre el esquema 'cerlum'
ALTER ROLE authenticator SET search_path = public, cerlum, extensions;
ALTER ROLE service_role SET search_path = public, cerlum, extensions;
ALTER ROLE postgres SET search_path = public, cerlum, extensions;
ALTER DATABASE postgres SET search_path = public, cerlum, extensions;

-- 4. ASEGURAR PERMISOS
GRANT USAGE ON SCHEMA cerlum TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA cerlum TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA cerlum TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA cerlum TO postgres, anon, authenticated, service_role;

-- 5. DIAGNÓSTICO FINAL (Para ver si se aplicó)
SELECT 
    current_setting('search_path') as path_actual,
    (SELECT count(*) FROM information_schema.triggers WHERE event_object_schema = 'auth' AND event_object_table = 'users') as triggers_restantes;

COMMIT;
