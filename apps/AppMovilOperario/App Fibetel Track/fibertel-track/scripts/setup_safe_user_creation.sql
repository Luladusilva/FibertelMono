-- FUNCIÓN SEGURA PARA CREAR USUARIOS DESDE LA APP (RPC)
-- Esta función permite crear usuarios desde la app sin depender de triggers inestables

CREATE OR REPLACE FUNCTION cerlum.create_new_user(
  email_input TEXT,
  password_input TEXT,
  role_name_input TEXT,
  full_name_input TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER -- Se ejecuta con permisos de superusuario
SET search_path = public, cerlum, extensions
AS $$
DECLARE
  v_user_id UUID;
  v_role_id UUID;
  v_encrypted_pw TEXT;
BEGIN
  -- 1. Verificar si el rol existe
  SELECT id INTO v_role_id FROM cerlum.role WHERE name = role_name_input;
  IF v_role_id IS NULL THEN
    RETURN jsonb_build_object('error', 'Rol no válido');
  END IF;

  -- 2. Verificar si el usuario ya existe
  IF EXISTS (SELECT 1 FROM auth.users WHERE email = email_input) THEN
    RETURN jsonb_build_object('error', 'El usuario ya existe');
  END IF;

  -- 3. Generar ID y Password
  v_user_id := extensions.uuid_generate_v4();
  v_encrypted_pw := crypt(password_input, gen_salt('bf'));

  -- 4. Insertar en auth.users (Identidad)
  INSERT INTO auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at, 
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token
  ) VALUES (
    v_user_id, 'authenticated', 'authenticated', email_input, 
    v_encrypted_pw, NOW(), 
    '{"provider":"email","providers":["email"]}', 
    jsonb_build_object('full_name', full_name_input), 
    NOW(), NOW(), ''
  );

  -- 5. Insertar en cerlum.auth_users (Vinculación)
  INSERT INTO cerlum.auth_users (id, role_id, status)
  VALUES (v_user_id, v_role_id, 'active');

  -- 6. Insertar en tabla específica según rol (Opcional, pero recomendado)
  IF role_name_input = 'tecnico' THEN
    INSERT INTO cerlum.technicians (id, user_id, full_name, status)
    VALUES (extensions.uuid_generate_v4(), v_user_id, full_name_input, 'active');
  END IF;

  RETURN jsonb_build_object('success', true, 'user_id', v_user_id);
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('error', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION cerlum.create_new_user TO authenticated, service_role, anon;
