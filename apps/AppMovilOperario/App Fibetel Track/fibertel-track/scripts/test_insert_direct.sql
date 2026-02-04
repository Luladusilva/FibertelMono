-- Script 2: PRUEBA DE FUEGO (Simple)
-- Ejecuta esto en el SQL Editor (botón RUN, no Explain).
-- Si falla, el mensaje de error nos dirá EXACTAMENTE qué está mal.

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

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
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'test_error_500@fibertel.com',
    crypt('password123', gen_salt('bf')),
    now(),
    '{"provider": "email", "providers": ["email"]}',
    '{}',
    now(),
    now()
);

-- Si ves "Query returned successfully", entonces la base de datos está perfecta
-- y el problema es otra cosa (SMTP, Configuración de Proyecto).
