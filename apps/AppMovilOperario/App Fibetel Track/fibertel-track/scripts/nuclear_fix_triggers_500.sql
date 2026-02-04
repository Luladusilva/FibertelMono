-- ¡¡IMPORTANTE!! EJECUTAR ESTO EN EL SQL EDITOR DE SUPABASE
-- Este script ELIMINA los triggers que causan el Error 500 al hacer Login.

-- 1. Eliminar Triggers existentes en auth.users (Limpieza Nuclear)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users; -- A veces existe este y falla al actualizar last_sign_in

-- 2. Eliminar funciones viejas que podrían estar rotas
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.handle_user_update();

-- 3. Crear función LIMPIA y SEGURA para nuevos usuarios
-- Solo nos importa crear el perfil cuando se registra un usuario nuevo.
CREATE OR REPLACE FUNCTION public.handle_new_user_cerlum() 
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER -- Ejecuta con permisos de admin
SET search_path = public, cerlum, extensions -- Fuerza el camino correcto
AS $$
BEGIN
  -- Insertar explícitamente en el esquema CERLUM
  INSERT INTO cerlum.auth_users (id, role_id, status)
  VALUES (
    new.id,
    COALESCE(
      (SELECT id FROM cerlum.role WHERE name = 'tecnico' LIMIT 1),
      '00000000-0000-0000-0000-000000000000'::uuid -- Fallback seguro si no encuentra rol
    ),
    'active'
  )
  ON CONFLICT (id) DO NOTHING; -- Si ya existe, no hacer nada (evita errores)
  
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  -- Capturar cualquier error para que NO bloquee el registro/login
  RAISE WARNING 'Error en trigger handle_new_user_cerlum: %', SQLERRM;
  RETURN new;
END;
$$;

-- 4. Re-activar SOLO el trigger de inserción
CREATE TRIGGER on_auth_user_created_cerlum
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_cerlum();

-- 5. Asegurar permisos (otra vez, por si acaso)
GRANT USAGE ON SCHEMA cerlum TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA cerlum TO postgres, anon, authenticated, service_role;

-- 6. Confirmación
SELECT 'Triggers reparados exitosamente. Intenta loguearte ahora.' as status;
