-- SCRIPT DE RECREACIÓN FINAL DE USUARIOS DE PRUEBA
-- Ejecutar en SQL Editor de Supabase

BEGIN;

-- 1. Asegurar extensiones
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- 2. Limpiar usuarios defectuosos anteriores
DELETE FROM auth.users WHERE email IN ('supervisor@fibertel.com', 'tecnico@fibertel.com');

-- 3. Crear SUPERVISOR (Password: 123456)
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    extensions.uuid_generate_v4(),
    'authenticated',
    'authenticated',
    'supervisor@fibertel.com',
    extensions.crypt('123456', extensions.gen_salt('bf')), -- Encriptación correcta
    NOW(), -- Confirmado inmediatamente
    '{"provider":"email","providers":["email"]}',
    '{}',
    NOW(),
    NOW(),
    '',
    ''
);

-- Vincular Supervisor en cerlum.auth_users
INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT id, (SELECT id FROM cerlum.role WHERE name = 'supervisor'), 'active'
FROM auth.users WHERE email = 'supervisor@fibertel.com'
ON CONFLICT (id) DO NOTHING;


-- 4. Crear TÉCNICO (Password: 123456)
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    extensions.uuid_generate_v4(),
    'authenticated',
    'authenticated',
    'tecnico@fibertel.com',
    extensions.crypt('123456', extensions.gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    NOW(),
    NOW(),
    '',
    ''
);

-- Vincular Técnico en cerlum.auth_users
INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT id, (SELECT id FROM cerlum.role WHERE name = 'tecnico'), 'active'
FROM auth.users WHERE email = 'tecnico@fibertel.com'
ON CONFLICT (id) DO NOTHING;

-- Crear perfil de Técnico en cerlum.technicians (necesario para la app)
INSERT INTO cerlum.technicians (id, user_id, full_name, status)
SELECT 
    extensions.uuid_generate_v4(),
    id,
    'Técnico de Prueba',
    'active'
FROM auth.users WHERE email = 'tecnico@fibertel.com'
ON CONFLICT DO NOTHING;

COMMIT;

SELECT email, 'Usuario creado y listo' as estado FROM auth.users WHERE email IN ('supervisor@fibertel.com', 'tecnico@fibertel.com');
