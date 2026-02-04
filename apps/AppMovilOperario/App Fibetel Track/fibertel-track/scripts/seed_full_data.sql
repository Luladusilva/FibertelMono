-- Script completo para poblar la base de datos con datos de prueba
-- Ejecutar este script en el Editor SQL de Supabase
-- IMPORTANTE: Este script asume que las extensiones necesarias (pgcrypto) están habilitadas.

-- 1. Limpiar datos existentes (Opcional, comentar si se quiere preservar datos)
TRUNCATE TABLE cerlum.ticket_executions CASCADE;
TRUNCATE TABLE cerlum.tickets CASCADE;
TRUNCATE TABLE cerlum.services CASCADE;
TRUNCATE TABLE cerlum.customers CASCADE;
TRUNCATE TABLE cerlum.technicians CASCADE;
TRUNCATE TABLE cerlum.auth_users CASCADE;
TRUNCATE TABLE cerlum.role CASCADE;
TRUNCATE TABLE cerlum.plans CASCADE;
TRUNCATE TABLE cerlum.naps CASCADE;
TRUNCATE TABLE cerlum.nap_ports CASCADE;

-- 2. Insertar Roles (UUIDs válidos)
INSERT INTO cerlum.role (id, name) VALUES
  ('00000000-0000-0000-0000-000000000001', 'admin'),
  ('00000000-0000-0000-0000-000000000002', 'supervisor'),
  ('00000000-0000-0000-0000-000000000003', 'tecnico')
ON CONFLICT (id) DO NOTHING;

-- 3. Insertar Usuarios de Autenticación (Supabase Auth)
-- Contraseña para todos: 123456
-- UUIDs deben ser válidos hexadecimales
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
) VALUES
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000011', 'authenticated', 'authenticated', 'admin@fibertel.com', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"]}', '{}', now(), now(), '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000012', 'authenticated', 'authenticated', 'supervisor@fibertel.com', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"]}', '{}', now(), now(), '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000013', 'authenticated', 'authenticated', 'juan@fibertel.com', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"]}', '{}', now(), now(), '', '')
ON CONFLICT (id) DO NOTHING;

-- 4. Vincular Usuarios a Roles (cerlum.auth_users)
INSERT INTO cerlum.auth_users (id, role_id, status) VALUES
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'active'), -- Admin
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000002', 'active'), -- Supervisor
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000003', 'active')  -- Tecnico
ON CONFLICT (id) DO NOTHING;

-- 5. Crear Perfil de Técnico
INSERT INTO cerlum.technicians (id, user_id, full_name, phone, zone, status, email) VALUES
  ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000013', 'Juan Pérez', '999888777', 'Norte', 'active', 'juan@fibertel.com')
ON CONFLICT (id) DO NOTHING;

-- 6. Crear Planes
INSERT INTO cerlum.plans (name, price, download_speed, upload_speed) VALUES
  ('Plan 50M', 79.00, 50, 10),
  ('Plan 100M', 99.00, 100, 20);

-- 7. Crear NAPs y Puertos
INSERT INTO cerlum.naps (name, latitude, longitude, total_ports, zone) VALUES
  ('NAP-001', -12.046374, -77.042793, 16, 'Norte'),
  ('NAP-002', -12.047374, -77.043793, 16, 'Norte');

INSERT INTO cerlum.nap_ports (nap_id, port_number, status)
SELECT id, generate_series(1, 16), 'free'
FROM cerlum.naps
WHERE NOT EXISTS (SELECT 1 FROM cerlum.nap_ports WHERE nap_id = cerlum.naps.id);

-- 8. Crear Clientes de Prueba
INSERT INTO cerlum.customers (user_id, document_type, document_number, full_name, phone, email, billing_document_type) VALUES
  (gen_random_uuid(), 'DNI', '12345678', 'Cliente Prueba 1', '987654321', 'cliente1@example.com', 'BOLETA'),
  (gen_random_uuid(), 'DNI', '87654321', 'Cliente Prueba 2', '912345678', 'cliente2@example.com', 'BOLETA');

-- 9. Crear Servicios
INSERT INTO cerlum.services (customer_id, plan_id, address_text, latitude, longitude, status, monthly_amount)
SELECT c.id, p.id, 'Av. Siempre Viva 123', -12.046000, -77.042000, 'active', p.price
FROM cerlum.customers c
CROSS JOIN cerlum.plans p
WHERE c.document_number = '12345678' AND p.name = 'Plan 50M';

-- 10. Crear Tickets (Orden de Trabajo para el técnico)
INSERT INTO cerlum.tickets (type, customer_id, service_id, technician_id, priority, status, subject, description)
SELECT 'work_order', c.id, s.id, t.id, 'high', 'open', 'Instalación FTTH', 'Instalar servicio nuevo en domicilio'
FROM cerlum.customers c
JOIN cerlum.services s ON s.customer_id = c.id
CROSS JOIN cerlum.technicians t
WHERE c.document_number = '12345678' AND t.email = 'juan@fibertel.com';
