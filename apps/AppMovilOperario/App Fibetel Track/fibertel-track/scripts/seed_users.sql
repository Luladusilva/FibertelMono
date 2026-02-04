INSERT INTO cerlum.role (name) VALUES
('admin'),('supervisor'),('tecnico')
ON CONFLICT (name) DO NOTHING;

-- Plans (No unique constraint on name, using WHERE NOT EXISTS)
INSERT INTO cerlum.plans (name, price, download_speed, upload_speed)
SELECT 'Plan 50M', 79.00, 50, 10
WHERE NOT EXISTS (SELECT 1 FROM cerlum.plans WHERE name = 'Plan 50M');

INSERT INTO cerlum.plans (name, price, download_speed, upload_speed)
SELECT 'Plan 100M', 99.00, 100, 20
WHERE NOT EXISTS (SELECT 1 FROM cerlum.plans WHERE name = 'Plan 100M');

INSERT INTO cerlum.plans (name, price, download_speed, upload_speed)
SELECT 'Plan 200M', 129.00, 200, 40
WHERE NOT EXISTS (SELECT 1 FROM cerlum.plans WHERE name = 'Plan 200M');

INSERT INTO cerlum.materials (name, code, unit) VALUES
('Bobina Fibra Óptica', 'MAT-FIB-001', 'unidad'),
('Conectores SC/APC', 'MAT-CON-001', 'pieza'),
('ONT WiFi 6', 'MAT-ONT-001', 'unidad')
ON CONFLICT (code) DO NOTHING;

INSERT INTO cerlum.tools (name, code, description, status) VALUES
('Medidor de Potencia', 'TOOL-PWR-001', 'Medición de dBm', 'available'),
('Fusionadora', 'TOOL-FUS-001', 'Fusión de fibra', 'available'),
('Cortadora', 'TOOL-CUT-001', 'Corte de fibra', 'available')
ON CONFLICT (code) DO NOTHING;

-- Naps (No unique constraint on name, using WHERE NOT EXISTS)
INSERT INTO cerlum.naps (name, latitude, longitude, total_ports, zone)
SELECT 'NAP-001', -12.0630, -77.0400, 16, 'Centro'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.naps WHERE name = 'NAP-001');

INSERT INTO cerlum.naps (name, latitude, longitude, total_ports, zone)
SELECT 'NAP-002', -12.0700, -77.0300, 16, 'Norte'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.naps WHERE name = 'NAP-002');

INSERT INTO cerlum.naps (name, latitude, longitude, total_ports, zone)
SELECT 'NAP-003', -12.0800, -77.0500, 16, 'Sur'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.naps WHERE name = 'NAP-003');

-- Creación de usuarios en auth_users
-- ADMIN
INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='admin@fibertel.com'), gen_random_uuid()),
       (SELECT id FROM cerlum.role WHERE name='admin'), 'active'
ON CONFLICT (id) DO NOTHING;

-- SUPERVISORES
INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='supervisor@fibertel.com'), gen_random_uuid()),
       (SELECT id FROM cerlum.role WHERE name='supervisor'), 'active'
ON CONFLICT (id) DO NOTHING;

INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='supervisor2@fibertel.com'), gen_random_uuid()),
       (SELECT id FROM cerlum.role WHERE name='supervisor'), 'active'
ON CONFLICT (id) DO NOTHING;

-- TÉCNICOS
INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='juan@fibertel.com'), gen_random_uuid()),
       (SELECT id FROM cerlum.role WHERE name='tecnico'), 'active'
ON CONFLICT (id) DO NOTHING;

INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='pedro@fibertel.com'), gen_random_uuid()),
       (SELECT id FROM cerlum.role WHERE name='tecnico'), 'active'
ON CONFLICT (id) DO NOTHING;

INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='tecnico2@fibertel.com'), gen_random_uuid()),
       (SELECT id FROM cerlum.role WHERE name='tecnico'), 'active'
ON CONFLICT (id) DO NOTHING;

INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='tecnico3@fibertel.com'), gen_random_uuid()),
       (SELECT id FROM cerlum.role WHERE name='tecnico'), 'active'
ON CONFLICT (id) DO NOTHING;

-- Perfiles de Técnicos
INSERT INTO cerlum.technicians (user_id, full_name, phone, zone, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='juan@fibertel.com'), gen_random_uuid()),
       'Juan Perez','999888777','Centro','active'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.technicians WHERE full_name='Juan Perez');

INSERT INTO cerlum.technicians (user_id, full_name, phone, zone, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='pedro@fibertel.com'), gen_random_uuid()),
       'Pedro Tecnico','988777666','Norte','active'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.technicians WHERE full_name='Pedro Tecnico');

INSERT INTO cerlum.technicians (user_id, full_name, phone, zone, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='tecnico2@fibertel.com'), gen_random_uuid()),
       'Maria Lopez','977666555','Sur','active'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.technicians WHERE full_name='Maria Lopez');

INSERT INTO cerlum.technicians (user_id, full_name, phone, zone, status)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='tecnico3@fibertel.com'), gen_random_uuid()),
       'Carlos Ruiz','966555444','Norte','active'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.technicians WHERE full_name='Carlos Ruiz');


-- Clientes y Servicios
INSERT INTO cerlum.customers (user_id, document_type, document_number, full_name, phone, email, billing_document_type)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='cliente1@fibertel.com'), gen_random_uuid()),
       'DNI','12345678','Carlos Gomez','987654321','cliente1@fibertel.com','BOLETA'
ON CONFLICT (document_number) DO NOTHING;

INSERT INTO cerlum.customers (user_id, document_type, document_number, full_name, phone, email, billing_document_type)
SELECT COALESCE((SELECT id FROM auth.users WHERE email='cliente2@fibertel.com'), gen_random_uuid()),
       'RUC','20123456789','Empresa XYZ SAC','012345678','cliente2@fibertel.com','FACTURA'
ON CONFLICT (document_number) DO NOTHING;

INSERT INTO cerlum.services (customer_id, plan_id, address_text, latitude, longitude, status, billing_day, monthly_amount, sync_status, sync_attempts)
SELECT c.id, (SELECT id FROM cerlum.plans WHERE name='Plan 100M'),
       'Av. Libertador 1234', -12.0605, -77.0415, 'active', 10, 99.00, 'pending', 0
FROM cerlum.customers c WHERE c.document_number='12345678'
AND NOT EXISTS (SELECT 1 FROM cerlum.services WHERE customer_id=c.id);

INSERT INTO cerlum.services (customer_id, plan_id, address_text, latitude, longitude, status, billing_day, monthly_amount, sync_status, sync_attempts)
SELECT c.id, (SELECT id FROM cerlum.plans WHERE name='Plan 200M'),
       'Calle 50 456', -12.0750, -77.0350, 'suspended', 15, 129.00, 'pending', 0
FROM cerlum.customers c WHERE c.document_number='20123456789'
AND NOT EXISTS (SELECT 1 FROM cerlum.services WHERE customer_id=c.id);

-- Puertos NAP
INSERT INTO cerlum.nap_ports (nap_id, port_number, status)
SELECT n.id, num, 'free'
FROM cerlum.naps n
CROSS JOIN generate_series(1,16) AS num
LEFT JOIN cerlum.nap_ports np ON np.nap_id = n.id AND np.port_number = num
WHERE np.id IS NULL;

-- Tickets y Asignaciones
INSERT INTO cerlum.tickets (type, customer_id, service_id, technician_id, category, priority, status, subject, description)
SELECT 'work_order', c.id, s.id, t.id, 'installation', 'high', 'open', 'Instalación FTTH', 'Instalación nueva en cliente'
FROM cerlum.customers c
JOIN cerlum.services s ON s.customer_id = c.id AND c.document_number='12345678'
JOIN cerlum.technicians t ON t.full_name='Juan Perez'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.tickets WHERE subject='Instalación FTTH');

INSERT INTO cerlum.tickets (type, customer_id, service_id, technician_id, category, priority, status, subject, description)
SELECT 'ticket', c.id, s.id, t.id, 'repair', 'urgent', 'in_progress', 'Reparación ONT', 'ONT reinicio y baja potencia'
FROM cerlum.customers c
JOIN cerlum.services s ON s.customer_id = c.id AND c.document_number='20123456789'
JOIN cerlum.technicians t ON t.full_name='Pedro Tecnico'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.tickets WHERE subject='Reparación ONT');

-- Ejecución de Tickets (Corrección CTE)
WITH selected_port AS (
  SELECT np.id
  FROM cerlum.nap_ports AS np
  JOIN cerlum.naps AS n ON n.id = np.nap_id
  WHERE n.name = 'NAP-001'
    AND np.status = 'free'
  ORDER BY np.port_number ASC
  LIMIT 1
)
INSERT INTO cerlum.ticket_executions (ticket_id, nap_port_id, signal_dbm, notes, photos_urls)
SELECT tk.id, sp.id, -19.5,
       'Instalación completada, potencia OK',
       ARRAY['https://example.com/foto1.jpg','https://example.com/foto2.jpg']
FROM cerlum.tickets AS tk
CROSS JOIN selected_port AS sp
WHERE tk.subject = 'Instalación FTTH'
AND NOT EXISTS (SELECT 1 FROM cerlum.ticket_executions WHERE ticket_id=tk.id);

-- Actualizar puerto ocupado
UPDATE cerlum.nap_ports SET status='occupied', connected_service_id = (
  SELECT s.id FROM cerlum.services s
  JOIN cerlum.customers c ON c.id = s.customer_id AND c.document_number='12345678'
)
WHERE id IN (
  SELECT te.nap_port_id
  FROM cerlum.ticket_executions te
  JOIN cerlum.tickets tk ON tk.id = te.ticket_id AND tk.subject='Instalación FTTH'
);

-- Facturación y Pagos
INSERT INTO cerlum.invoices (service_id, period, subtotal, igv, total, status, due_date, payment_link, izipay_order_id)
SELECT s.id, '2026-01', 99.00, 17.82, 116.82, 'pending', (current_date + interval '10 day')::date, NULL, NULL
FROM cerlum.services s
JOIN cerlum.customers c ON c.id = s.customer_id AND c.document_number='12345678'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.invoices WHERE service_id=s.id AND period='2026-01');

INSERT INTO cerlum.payments (customer_id, transaction_reference, payment_method, amount_received, payment_date, raw_webhook_data)
SELECT c.id, 'YAPE-0001', 'YAPE', 116.82, now(), NULL
FROM cerlum.customers c WHERE c.document_number='12345678'
AND NOT EXISTS (SELECT 1 FROM cerlum.payments WHERE transaction_reference='YAPE-0001');

INSERT INTO cerlum.payment_allocations (payment_id, invoice_id, amount_applied)
SELECT p.id, i.id, i.total
FROM cerlum.payments p
JOIN cerlum.customers c ON c.id = p.customer_id AND c.document_number='12345678'
JOIN cerlum.invoices i ON i.service_id IN (SELECT id FROM cerlum.services WHERE customer_id=c.id)
AND i.period='2026-01' AND i.status='pending'
WHERE NOT EXISTS (SELECT 1 FROM cerlum.payment_allocations WHERE payment_id=p.id);

UPDATE cerlum.invoices SET status='paid'
WHERE id IN (
  SELECT i.id
  FROM cerlum.payment_allocations pa
  JOIN cerlum.invoices i ON i.id = pa.invoice_id
);
