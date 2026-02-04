-- Script para Solucionar Error 500 en Login (AuthApiError: unexpected_failure)
-- Este error suele ocurrir cuando hay "Triggers" (disparadores) antiguos en la tabla de usuarios
-- que intentan escribir en tablas que ya no existen o han cambiado.

-- 1. Eliminar TODOS los triggers en auth.users (Supabase no trae triggers por defecto aquí, son personalizados)
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT trigger_name 
        FROM information_schema.triggers 
        WHERE event_object_schema = 'auth' 
        AND event_object_table = 'users'
    LOOP
        RAISE NOTICE 'Eliminando trigger conflictivo: %', r.trigger_name;
        EXECUTE 'DROP TRIGGER IF EXISTS ' || quote_ident(r.trigger_name) || ' ON auth.users CASCADE';
    END LOOP;
END $$;

-- 2. Asegurar que los permisos son correctos (por si acaso)
GRANT USAGE ON SCHEMA cerlum TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA cerlum TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA cerlum TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA cerlum GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA cerlum GRANT ALL ON TABLES TO service_role;

-- 3. Mensaje de confirmación
DO $$
BEGIN
    RAISE NOTICE '✅ Limpieza de triggers y permisos completada. Intenta iniciar sesión nuevamente.';
END $$;
