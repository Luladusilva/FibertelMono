-- Script para VERIFICAR si la prueba de inserción funcionó
-- Ejecuta esto en el SQL Editor y mira la pestaña "Results" (Resultados)

SELECT id, email, created_at 
FROM auth.users 
WHERE email = 'test_error_500@fibertel.com';

-- GUÍA DE RESULTADOS:
-- 1. Si aparece una fila con el email 'test_error_500@fibertel.com':
--    -> ¡BUENA NOTICIA! La base de datos está sana. Los triggers ya no bloquean la creación de usuarios.
--    -> El problema del Error 500 en la app es probablemente de PERMISOS (la app no tiene permiso para insertar).

-- 2. Si el resultado está VACÍO (sin filas):
--    -> La prueba anterior falló silenciosamente o hubo un error que no vimos.
