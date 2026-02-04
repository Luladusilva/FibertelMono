-- Script para asegurar que el usuario ADMIN existe y tiene la contraseña correcta
-- Ejecuta esto y mira los RESULTADOS.

-- 1. Verificar si el usuario ya existe
SELECT id, email, created_at, last_sign_in_at 
FROM auth.users 
WHERE email = 'admin@fibertel.com';

-- 2. Si NO existe (resultado vacío), lo creamos manualmente aquí:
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
) 
SELECT 
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-0000-0000-000000000011',
  'authenticated',
  'authenticated',
  'admin@fibertel.com',
  crypt('123456', gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(),
  now()
WHERE NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@fibertel.com');

-- 3. Aseguramos que tenga su rol en cerlum.auth_users
INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT 
  '00000000-0000-0000-0000-000000000011',
  '00000000-0000-0000-0000-000000000001', -- ID de rol admin
  'active'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.auth_users WHERE id = '00000000-0000-0000-0000-000000000011');

SELECT 'Usuario admin verificado/creado. Contraseña: 123456' as estado;
