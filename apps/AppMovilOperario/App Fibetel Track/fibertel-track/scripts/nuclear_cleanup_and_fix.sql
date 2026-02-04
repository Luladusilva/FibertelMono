-- SCRIPT DE REPARACIÓN DEFINITIVA (Nuclear Fix v2)
-- Ejecutar TODO este contenido en el SQL Editor de Supabase

BEGIN;

-- 1. Asegurar que las extensiones necesarias existen
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- 2. Asegurar que el esquema 'cerlum' existe
CREATE SCHEMA IF NOT EXISTS cerlum;

-- 3. Limpiar CUALQUIER trigger en auth.users que pueda estar fallando
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.handle_user_update();

-- 4. Re-crear tablas base en 'cerlum' si no existen (ajustado a tipos existentes)
CREATE TABLE IF NOT EXISTS cerlum.role (
    id UUID DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS cerlum.auth_users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role_id UUID REFERENCES cerlum.role(id),
    status TEXT DEFAULT 'active',
    last_sign_in_at TIMESTAMP WITH TIME ZONE
);

-- 5. Insertar Roles Básicos si no existen
INSERT INTO cerlum.role (name) VALUES
('admin'),
('supervisor'),
('tecnico'),
('gestor')
ON CONFLICT (name) DO NOTHING;

-- 6. CORREGIR PERMISOS (CRÍTICO)
GRANT USAGE ON SCHEMA cerlum TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA cerlum TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA cerlum TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA cerlum TO postgres, anon, authenticated, service_role;

GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA extensions TO postgres, anon, authenticated, service_role;

-- 7. CORREGIR SEARCH_PATH
ALTER DATABASE postgres SET search_path TO public, cerlum, extensions;
ALTER ROLE authenticator SET search_path TO public, cerlum, extensions;
ALTER ROLE service_role SET search_path TO public, cerlum, extensions;
ALTER ROLE postgres SET search_path TO public, cerlum, extensions;

-- 8. Asegurar usuario Admin (Vinculación segura)
DO $$
DECLARE
    v_admin_role_id UUID;
    v_user_id UUID;
BEGIN
    SELECT id INTO v_admin_role_id FROM cerlum.role WHERE name = 'admin';
    
    -- Intentar vincular usuarios huérfanos de auth.users a cerlum.auth_users
    FOR v_user_id IN SELECT id FROM auth.users WHERE email = 'admin@fibertel.com' LOOP
        -- Solo insertar si encontramos el rol admin
        IF v_admin_role_id IS NOT NULL THEN
            INSERT INTO cerlum.auth_users (id, role_id, status)
            VALUES (v_user_id, v_admin_role_id, 'active')
            ON CONFLICT (id) DO NOTHING;
        END IF;
    END LOOP;
END $$;

COMMIT;

SELECT 'Reparación v2 completada exitosamente' as resultado;
