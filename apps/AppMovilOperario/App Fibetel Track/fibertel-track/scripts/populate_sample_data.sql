-- =================================================================================
-- SCRIPT DE POBLACIÓN DE DATOS DE PRUEBA (HERRAMIENTAS, NAPS, ORDENES)
-- Ubicaciones basadas en Lima, Perú
-- =================================================================================

DO $$
DECLARE
  v_tech_id uuid;
  v_customer_id uuid := gen_random_uuid();
  v_service_id uuid := gen_random_uuid();
  v_nap_id uuid := gen_random_uuid();
BEGIN
  -- 1. Obtener ID del técnico de pruebas (creado en setup_test_users.sql)
  SELECT id INTO v_tech_id FROM cerlum.technicians WHERE email = 'tecnico@cerlum.com' LIMIT 1;

  IF v_tech_id IS NULL THEN
    RAISE NOTICE 'Técnico no encontrado. Ejecute primero setup_test_users.sql';
    RETURN;
  END IF;

  -- 2. POBLAR HERRAMIENTAS (cerlum.tools)
  INSERT INTO cerlum.tools (name, code, description, status) VALUES
  ('Fusionadora de Fibra Óptica', 'TOOL-001', 'Fusionadora Fujikura 70S', 'available'),
  ('OTDR Portátil', 'TOOL-002', 'Medidor de reflectometría óptica', 'available'),
  ('Power Meter / OPM', 'TOOL-003', 'Medidor de potencia óptica digital', 'available'),
  ('VFL (Visual Fault Locator)', 'TOOL-004', 'Lápiz láser de 30mw para fibra', 'available'),
  ('Escalera Telescópica 7m', 'TOOL-005', 'Escalera de fibra de vidrio diecléctrica', 'available'),
  ('Kit de Limpieza Pro', 'TOOL-006', 'Alcohol isopropílico y paños sin pelusa', 'available')
  ON CONFLICT (code) DO NOTHING;

  -- 3. POBLAR MATERIALES (cerlum.materials)
  INSERT INTO cerlum.materials (name, code, unit) VALUES
  ('Cable Drop 1 Hilo G657A2', 'MAT-001', 'METROS'),
  ('Conector Mecánico SC/APC', 'MAT-002', 'UNIDADES'),
  ('Roseta Óptica Pared', 'MAT-003', 'UNIDADES'),
  ('Patchcord SC/APC-SC/APC 3m', 'MAT-004', 'UNIDADES'),
  ('Splitter PLC 1x8 SC/APC', 'MAT-005', 'UNIDADES')
  ON CONFLICT (code) DO NOTHING;

  -- 4. POBLAR NAPS (cerlum.naps)
  INSERT INTO cerlum.naps (id, name, latitude, longitude, total_ports, zone) VALUES
  (v_nap_id, 'NAP-CENTRO-01', -12.046374, -77.042793, 16, 'Cercado de Lima'),
  (gen_random_uuid(), 'NAP-CENTRO-02', -12.045000, -77.040000, 16, 'Cercado de Lima'),
  (gen_random_uuid(), 'NAP-MIRAFLORES-01', -12.121147, -77.029785, 16, 'Miraflores')
  ON CONFLICT (id) DO NOTHING;

  -- 5. POBLAR PUERTOS PARA EL NAP (cerlum.nap_ports)
  FOR i IN 1..16 LOOP
    INSERT INTO cerlum.nap_ports (nap_id, port_number, status)
    VALUES (v_nap_id, i, CASE WHEN i <= 2 THEN 'occupied' ELSE 'free' END);
  END LOOP;

  -- 6. POBLAR CLIENTE Y SERVICIO (cerlum.customers, cerlum.services)
  INSERT INTO cerlum.customers (id, user_id, document_type, document_number, full_name, phone, email, billing_document_type)
  VALUES (v_customer_id, gen_random_uuid(), 'DNI', '77778888', 'Juan Pérez Demo', '999888777', 'juan.perez@example.com', 'BOLETA');

  INSERT INTO cerlum.services (id, customer_id, address_text, latitude, longitude, status, monthly_amount)
  VALUES (v_service_id, v_customer_id, 'Av. Tacna 456, Cercado de Lima', -12.044500, -77.043000, 'active', 89.90);

  -- 7. POBLAR TICKETS / ORDENES ASIGNADAS AL TÉCNICO (cerlum.tickets)
  INSERT INTO cerlum.tickets (type, customer_id, service_id, technician_id, priority, status, subject, description)
  VALUES 
  ('work_order', v_customer_id, v_service_id, v_tech_id, 'high', 'open', 'Instalación Nueva Fibra', 'Cliente solicita instalación en segundo piso.'),
  ('ticket', v_customer_id, v_service_id, v_tech_id, 'medium', 'in_progress', 'Reparación de Señal', 'Cliente reporta señal intermitente en horas de la tarde.');

  RAISE NOTICE 'Datos de prueba poblados exitosamente.';

END $$;
