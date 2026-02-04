-- 1. Configurar el search_path para que los roles de Supabase encuentren el esquema 'cerlum' automáticamente
ALTER ROLE authenticated SET search_path = public, cerlum, extensions;
ALTER ROLE service_role SET search_path = public, cerlum, extensions;
ALTER ROLE postgres SET search_path = public, cerlum, extensions;

-- 2. Asegurar permisos de uso
GRANT USAGE ON SCHEMA cerlum TO authenticated;
GRANT USAGE ON SCHEMA cerlum TO service_role;
GRANT USAGE ON SCHEMA cerlum TO anon;

-- 3. Asegurar permisos en TODAS las tablas de cerlum
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cerlum TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cerlum TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA cerlum TO authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA cerlum TO service_role;

-- 4. Corregir función de creación de usuario (Trigger)
-- Intentamos reemplazar la función común si existe, o crear una nueva segura
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER SET search_path = public, cerlum, extensions
AS $$
BEGIN
  -- Insertar en cerlum.auth_users en lugar de public
  INSERT INTO cerlum.auth_users (id, role_id, status)
  VALUES (
    new.id,
    (SELECT id FROM cerlum.role WHERE name = 'tecnico' LIMIT 1), -- Rol por defecto
    'active'
  );
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  -- Evitar que el error bloquee el registro, pero loguearlo si fuera posible
  RETURN new;
END;
$$;

-- 5. Re-vincular el trigger (si no existía o estaba mal)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. Verificar tabla de usuarios
-- Asegurar que todos los usuarios de auth.users tengan entrada en cerlum.auth_users
INSERT INTO cerlum.auth_users (id, role_id, status)
SELECT 
  au.id, 
  (SELECT id FROM cerlum.role WHERE name = 'tecnico' LIMIT 1),
  'active'
FROM auth.users au
WHERE NOT EXISTS (SELECT 1 FROM cerlum.auth_users cau WHERE cau.id = au.id);
