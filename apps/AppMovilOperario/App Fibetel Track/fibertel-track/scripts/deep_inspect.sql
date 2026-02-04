-- Script de INSPECCIÓN PROFUNDA
-- Guarda esto en un archivo y ejecútalo.

-- 1. Verificar Esquemas
SELECT n.nspname as schema_name,
       pg_catalog.pg_get_userbyid(n.nspowner) as owner
FROM pg_catalog.pg_namespace n
WHERE n.nspname IN ('cerlum', 'auth', 'extensions', 'public');

-- 2. Verificar Extensiones
SELECT extname, nspname as schema_loc
FROM pg_extension e
JOIN pg_namespace n ON e.extnamespace = n.oid;

-- 3. Verificar Tablas en Cerlum
SELECT table_schema, table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'cerlum';

-- 4. Verificar Triggers en Auth.Users (CRÍTICO)
SELECT 
    trigger_schema,
    trigger_name,
    event_manipulation,
    action_statement,
    action_orientation,
    action_timing
FROM information_schema.triggers
WHERE event_object_schema = 'auth' 
AND event_object_table = 'users';

-- 5. Verificar configuración de Search Path actual
SHOW search_path;
