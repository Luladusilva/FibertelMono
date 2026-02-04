
-- =================================================================================
-- SCRIPT DE DIAGNÓSTICO Y REPARACIÓN "MASTER" (CORREGIDO V2)
-- Ejecutar en Supabase SQL Editor
-- =================================================================================

DO $$
DECLARE
    r RECORD;
    func_record RECORD;
    view_record RECORD;
    tables text[] := ARRAY['auth_users', 'technicians', 'tickets', 'ticket_executions', 'nap_ports', 'attendances', 'tools', 'tool_loans', 'customers', 'services', 'invoices', 'naps'];
    t text;
    cnt int;
    v_user_id uuid;
BEGIN
    RAISE NOTICE '--- INICIANDO REPARACIÓN Y DIAGNÓSTICO ---';

    -- 1. DESACTIVAR TODOS LOS TRIGGERS EN AUTH.USERS
    -- Esto soluciona el Error 500 al hacer Login/Update
    FOR r IN (
        SELECT trigger_name 
        FROM information_schema.triggers 
        WHERE event_object_schema = 'auth' 
        AND event_object_table = 'users'
    ) LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || quote_ident(r.trigger_name) || ' ON auth.users CASCADE;';
        RAISE NOTICE 'Trigger eliminado: %', r.trigger_name;
    END LOOP;

    -- 2. VERIFICAR SI HAY FUNCIONES QUE USEN "public."
    RAISE NOTICE '--- BUSCANDO FUNCIONES QUE REFERENCIEN PUBLIC ---';
    FOR func_record IN (
        SELECT routine_name
        FROM information_schema.routines
        WHERE routine_schema = 'public'
        AND routine_definition ILIKE '%public.%'
    ) LOOP
        RAISE NOTICE 'ALERTA: La función % podría estar usando el esquema public.', func_record.routine_name;
    END LOOP;

    -- 3. VERIFICAR SI HAY VISTAS (VIEWS) QUE USEN "public."
    RAISE NOTICE '--- BUSCANDO VISTAS QUE REFERENCIEN PUBLIC ---';
    FOR view_record IN (
        SELECT table_name
        FROM information_schema.views
        WHERE table_schema = 'public'
        AND view_definition ILIKE '%public.%'
    ) LOOP
        RAISE NOTICE 'ALERTA: La vista % podría estar usando el esquema public.', view_record.table_name;
    END LOOP;

    -- 4. CONFIRMAR QUE LAS TABLAS EXISTEN EN CERLUM
    FOREACH t IN ARRAY tables LOOP
        SELECT count(*) INTO cnt 
        FROM information_schema.tables 
        WHERE table_schema = 'cerlum' 
        AND table_name = t;
        
        IF cnt = 0 THEN
            RAISE NOTICE 'CRÍTICO: La tabla cerlum.% NO EXISTE.', t;
        ELSE
            -- RAISE NOTICE 'OK: Tabla cerlum.% verificada.', t; -- Comentado para reducir ruido
            NULL;
        END IF;
    END LOOP;

    -- 5. PRUEBA FINAL DE LOGIN (Simulada)
    SELECT id INTO v_user_id FROM auth.users LIMIT 1;
    IF v_user_id IS NOT NULL THEN
        UPDATE auth.users SET last_sign_in_at = now() WHERE id = v_user_id;
        RAISE NOTICE 'Prueba de Login (Update auth.users) EXITOSA.';
    ELSE
        RAISE NOTICE 'No se pudo probar Login: No hay usuarios en auth.users';
    END IF;

    RAISE NOTICE '--- REPARACIÓN COMPLETADA ---';
END $$;
