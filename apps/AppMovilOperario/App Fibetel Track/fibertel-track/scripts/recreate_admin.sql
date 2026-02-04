-- SCRIPT DE REINICIO DE USUARIO ADMIN Y AJUSTE DE PATH
-- Ejecutar en SQL Editor

BEGIN;

-- 1. AJUSTE DE SEARCH_PATH (Simplificación)
-- Quitamos 'cerlum' del path por defecto para evitar confusiones en el sistema de Auth.
-- Como la app usa .schema('cerlum'), esto NO romperá la app, pero puede arreglar el login.
ALTER ROLE authenticator SET search_path TO public, extensions;
ALTER ROLE service_role SET search_path TO public, extensions;
ALTER ROLE postgres SET search_path TO public, extensions;
ALTER DATABASE postgres SET search_path TO public, extensions;

-- 2. Asegurar que Extensions está accesible
GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;

-- 3. RECREAR USUARIO ADMIN
-- Borramos el usuario existente para eliminar cualquier corrupción de datos
DELETE FROM auth.users WHERE email = 'admin@fibertel.com';

-- Insertamos de nuevo con contraseña conocida '123456'
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    recovery_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000001',
    'authenticated',
    'authenticated',
    'admin@fibertel.com',
    crypt('123456', gen_salt('bf')),
    NOW(),
    NOW(),
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
);

-- 4. VINCULAR CON CERLUM.AUTH_USERS
-- Aseguramos que tenga su rol de admin
INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT 
    '00000000-0000-0000-0000-000000000001', 
    id, 
    'active'
FROM cerlum.role 
WHERE name = 'admin'
ON CONFLICT (id) DO UPDATE SET role_id = EXCLUDED.role_id;

-- 5. RECARGAR CONFIGURACIÓN
NOTIFY pgrst, 'reload config';

COMMIT;

SELECT 'Admin recreado y Search Path ajustado' as resultado;
