-- Script de Datos de Prueba para Esquema CERLUM (Versión Auto-Corrección)
-- Este script creará un usuario de prueba si no existe ninguno.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Insertar Roles
INSERT INTO cerlum.role (name) VALUES 
('admin'), ('supervisor'), ('tecnico') 
ON CONFLICT (name) DO NOTHING;

-- 2. Insertar Planes
INSERT INTO cerlum.plans (name, price, download_speed, upload_speed) 
SELECT 'Plan Básico 100Mb', 79.90, 100, 50 
WHERE NOT EXISTS (SELECT 1 FROM cerlum.plans WHERE name = 'Plan Básico 100Mb');

INSERT INTO cerlum.plans (name, price, download_speed, upload_speed) 
SELECT 'Plan Estándar 300Mb', 119.90, 300, 150 
WHERE NOT EXISTS (SELECT 1 FROM cerlum.plans WHERE name = 'Plan Estándar 300Mb');

INSERT INTO cerlum.plans (name, price, download_speed, upload_speed) 
SELECT 'Plan Gamer 600Mb', 199.90, 600, 600 
WHERE NOT EXISTS (SELECT 1 FROM cerlum.plans WHERE name = 'Plan Gamer 600Mb');

-- 3. Insertar Herramientas
INSERT INTO cerlum.tools (name, code, status) VALUES 
('Fusionadora de Fibra', 'FUS-001', 'available'), 
('Medidor de Potencia (OPM)', 'OPM-010', 'available'), 
('Escalera Telescópica', 'ESC-005', 'available'), 
('Taladro Percutor', 'TAL-003', 'damaged') 
ON CONFLICT (code) DO NOTHING;

-- 4. Bloque Principal (Usuarios y Datos Relacionales)
DO $$ 
DECLARE 
    v_user_id uuid; 
    v_role_tech_id uuid; 
    v_tech_id uuid; 
    v_cust1_id uuid; 
    v_cust2_id uuid; 
    v_plan_id uuid; 
    v_service1_id uuid; 
BEGIN 
    -- A. BUSCAR O CREAR USUARIO
    -- Primero intentamos buscar el usuario específico de prueba
    SELECT id INTO v_user_id FROM auth.users WHERE email = 'tecnico@fibertel.com' LIMIT 1;
    
    -- Si no existe, buscamos CUALQUIER usuario
    IF v_user_id IS NULL THEN
        SELECT id INTO v_user_id FROM auth.users LIMIT 1;
    END IF;

    -- Si sigue siendo NULL, lo CREAMOS
    IF v_user_id IS NULL THEN
        INSERT INTO auth.users (
            instance_id, id, aud, role, email, encrypted_password, 
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data, 
            created_at, updated_at, confirmation_token, recovery_token
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            gen_random_uuid(),
            'authenticated',
            'authenticated',
            'tecnico@fibertel.com',
            crypt('123456', gen_salt('bf')), -- Contraseña: 123456
            now(),
            '{"provider": "email", "providers": ["email"]}',
            '{}',
            now(),
            now(),
            '', ''
        ) RETURNING id INTO v_user_id;
        
        RAISE NOTICE '✅ Usuario creado automáticamente: tecnico@fibertel.com / 123456';
    ELSE
        RAISE NOTICE 'ℹ️ Usando usuario existente ID: %', v_user_id;
    END IF;

    -- B. Obtener ID del rol técnico 
    SELECT id INTO v_role_tech_id FROM cerlum.role WHERE name = 'tecnico'; 

    -- C. Insertar/Actualizar en cerlum.auth_users 
    INSERT INTO cerlum.auth_users (id, role_id, status) 
    VALUES (v_user_id, v_role_tech_id, 'active') 
    ON CONFLICT (id) DO UPDATE SET role_id = v_role_tech_id; 

    -- D. Crear registro de Técnico 
    INSERT INTO cerlum.technicians (user_id, full_name, phone, zone, status) 
    VALUES (v_user_id, 'Juan Técnico', '999888777', 'Zona Norte', 'active') 
    ON CONFLICT (user_id) DO NOTHING; 
    
    SELECT id INTO v_tech_id FROM cerlum.technicians WHERE user_id = v_user_id LIMIT 1; 

    -- E. Crear Clientes 
    INSERT INTO cerlum.customers (user_id, document_type, document_number, full_name, phone, email, billing_document_type) 
    VALUES (v_user_id, 'DNI', '45892301', 'Carlos Cliente', '987654321', 'cliente1@email.com', 'BOLETA') 
    ON CONFLICT (document_number) DO UPDATE SET full_name = EXCLUDED.full_name 
    RETURNING id INTO v_cust1_id; 

    IF v_cust1_id IS NULL THEN SELECT id INTO v_cust1_id FROM cerlum.customers WHERE document_number = '45892301'; END IF; 
    
    INSERT INTO cerlum.customers (user_id, document_type, document_number, full_name, phone, email, billing_document_type) 
    VALUES (v_user_id, 'RUC', '20123456781', 'Empresa Cliente SAC', '981234567', 'contacto@empresa.com', 'FACTURA') 
    ON CONFLICT (document_number) DO UPDATE SET full_name = EXCLUDED.full_name 
    RETURNING id INTO v_cust2_id; 

    IF v_cust2_id IS NULL THEN SELECT id INTO v_cust2_id FROM cerlum.customers WHERE document_number = '20123456781'; END IF; 

    -- F. Obtener un Plan
    SELECT id INTO v_plan_id FROM cerlum.plans LIMIT 1; 

    -- G. Crear Servicios 
    INSERT INTO cerlum.services (customer_id, plan_id, address_text, latitude, longitude, status, monthly_amount) 
    VALUES (v_cust1_id, v_plan_id, 'Av. Los Jazmines 123', -12.04318, -77.02824, 'active', 79.90) 
    RETURNING id INTO v_service1_id; 

    INSERT INTO cerlum.services (customer_id, plan_id, address_text, latitude, longitude, status, monthly_amount) 
    VALUES (v_cust2_id, v_plan_id, 'Calle Las Begonias 456', -12.09318, -77.04824, 'suspended', 199.90); 

    -- H. Crear Factura 
    INSERT INTO cerlum.invoices (service_id, status, due_date, total) 
    VALUES (v_service1_id, 'pending', CURRENT_DATE + INTERVAL '5 days', 79.90); 

    -- I. Crear Tickets 
    INSERT INTO cerlum.tickets (type, customer_id, service_id, technician_id, priority, status, subject, description) 
    VALUES 
    ('work_order', v_cust1_id, v_service1_id, v_tech_id, 'high', 'open', 'Instalación de Fibra', 'Cliente nuevo, requiere instalación completa.'), 
    ('ticket', v_cust2_id, NULL, v_tech_id, 'medium', 'in_progress', 'Revisión por lentitud', 'Cliente reporta caídas intermitentes.'); 

    -- J. Préstamo de herramienta 
    INSERT INTO cerlum.tool_loans (tool_id, technician_id, loan_date, returned) 
    SELECT id, v_tech_id, NOW(), false 
    FROM cerlum.tools WHERE code = 'FUS-001'; 

    RAISE NOTICE '✅ Datos insertados correctamente para usuario: %', v_user_id; 
END $$;
