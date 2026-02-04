
-- DIAGNÓSTICO PROFUNDO DE ERROR 500
-- Ejecuta esto y mira la pestaña "Results" o "Messages" en Supabase

DO $$
DECLARE
  v_user_id uuid;
BEGIN
  RAISE NOTICE '--- INICIANDO DIAGNÓSTICO ---';

  -- 1. Intentar encontrar un usuario para probar actualización
  SELECT id INTO v_user_id FROM auth.users LIMIT 1;
  
  IF v_user_id IS NULL THEN
    RAISE NOTICE 'No hay usuarios en auth.users para probar.';
  ELSE
    RAISE NOTICE 'Probando actualización dummy en usuario %', v_user_id;
    
    BEGIN
      -- Intentamos simular lo que hace el Login: actualizar last_sign_in_at
      -- Si esto falla, veremos el error real SQL aquí mismo.
      UPDATE auth.users 
      SET last_sign_in_at = now() 
      WHERE id = v_user_id;
      
      RAISE NOTICE '¡Éxito! La actualización funcionó. El problema podría ser otro.';
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE '¡ERROR CAPTURADO! --> %', SQLERRM;
      RAISE NOTICE 'Código de error: %', SQLSTATE;
      -- Si el error menciona un trigger específico, lo sabremos aquí.
    END;
  END IF;

  RAISE NOTICE '--- LISTA DE TRIGGERS ACTIVOS EN AUTH.USERS ---';
END $$;

-- 2. Listar triggers explícitamente fuera del bloque DO
SELECT 
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'auth' 
AND event_object_table = 'users';
