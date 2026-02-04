-- Script para otorgar permisos al esquema y tablas
-- Ejecutar en el Editor SQL de Supabase

-- 1. Permitir uso del esquema cerlum a roles de API
GRANT USAGE ON SCHEMA cerlum TO anon, authenticated, service_role;

-- 2. Permitir acceso total a las tablas para usuarios autenticados
-- (En producción, deberías ser más restrictivo usando RLS)
GRANT ALL ON ALL TABLES IN SCHEMA cerlum TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA cerlum TO service_role;

-- 3. Permitir uso de secuencias (para IDs autoincrementales si los hubiera)
GRANT ALL ON ALL SEQUENCES IN SCHEMA cerlum TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA cerlum TO service_role;

-- 4. Asegurar que futuras tablas hereden permisos
ALTER DEFAULT PRIVILEGES IN SCHEMA cerlum GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA cerlum GRANT ALL ON TABLES TO service_role;

-- 5. NOTA IMPORTANTE SOBRE API SETTINGS:
-- Asegúrate de que el esquema "cerlum" esté expuesto en la configuración de API de Supabase:
-- Ir a: Project Settings -> API -> Data API Settings -> Exposed schemas -> Agregar "cerlum"
