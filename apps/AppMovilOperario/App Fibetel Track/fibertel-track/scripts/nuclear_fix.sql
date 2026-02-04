-- Script NUCLEAR para arreglar login (Error 500)
-- Este script:
-- 1. Asegura que la encriptación de contraseñas funcione.
-- 2. DESACTIVA TODOS los triggers automáticos en la tabla de usuarios (causa principal del error 500).
-- 3. Borra y vuelve a crear los usuarios limpiamente.

-- 1. Habilitar extensión pgcrypto (necesaria para las contraseñas)
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 2. DESACTIVAR TRIGGERS en auth.users
-- Esto es CRÍTICO: Evita que Supabase intente ejecutar código antiguo/roto al iniciar sesión.
ALTER TABLE auth.users DISABLE TRIGGER ALL;

-- 3. Limpiar usuarios anteriores (para evitar duplicados o estados corruptos)
DELETE FROM cerlum.auth_users WHERE id IN (
    '00000000-0000-0000-0000-000000000011',
    '00000000-0000-0000-0000-000000000012',
    '00000000-0000-0000-0000-000000000013'
);
DELETE FROM auth.users WHERE email IN ('admin@fibertel.com', 'supervisor@fibertel.com', 'juan@fibertel.com');

-- 4. Insertar Roles (si no existen)
INSERT INTO cerlum.role (id, name) VALUES
  ('00000000-0000-0000-0000-000000000001', 'admin'),
  ('00000000-0000-0000-0000-000000000002', 'supervisor'),
  ('00000000-0000-0000-0000-000000000003', 'tecnico')
ON CONFLICT (id) DO NOTHING;

-- 5. Crear Usuarios en el sistema de Auth (Login)
-- Contraseña: 123456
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
  updated_at
) VALUES
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000011', 'authenticated', 'authenticated', 'admin@fibertel.com', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"]}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000012', 'authenticated', 'authenticated', 'supervisor@fibertel.com', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"]}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000013', 'authenticated', 'authenticated', 'juan@fibertel.com', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"]}', '{}', now(), now());

-- 6. Crear Usuarios en la tabla de Roles (cerlum.auth_users)
INSERT INTO cerlum.auth_users (id, role_id, status) VALUES
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'active'), -- Admin
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000002', 'active'), -- Supervisor
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000003', 'active')  -- Tecnico
ON CONFLICT (id) DO NOTHING;

SELECT 'USUARIOS RECREADOS Y TRIGGERS DESACTIVADOS. INTENTA LOGIN.' as resultado;
