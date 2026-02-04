-- SCRIPT DE RESET DE CONTRASEÑAS
-- Ejecutar en SQL Editor para asegurar que la contraseña sea '123456'

BEGIN;

-- Resetear contraseña de Supervisor
UPDATE auth.users 
SET encrypted_password = crypt('123456', gen_salt('bf'))
WHERE email = 'supervisor@fibertel.com';

-- Resetear contraseña de Técnico
UPDATE auth.users 
SET encrypted_password = crypt('123456', gen_salt('bf'))
WHERE email = 'tecnico@fibertel.com';

-- Resetear contraseña de Admin (por si acaso)
UPDATE auth.users 
SET encrypted_password = crypt('123456', gen_salt('bf'))
WHERE email = 'admin@fibertel.com';

COMMIT;

SELECT email, 'Contraseña reseteada a 123456' as status FROM auth.users WHERE email IN ('admin@fibertel.com', 'supervisor@fibertel.com', 'tecnico@fibertel.com');
