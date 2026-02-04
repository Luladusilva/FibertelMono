-- Script 1: AUDITORÍA DE TRIGGERS
-- Ejecuta esto y mira los RESULTADOS.
-- Nos dirá qué triggers están activos y QUÉ FUNCIONES ejecutan.

SELECT 
    trigger_schema,
    trigger_name,
    event_manipulation,
    action_statement as function_call
FROM information_schema.triggers
WHERE event_object_schema = 'auth'
AND event_object_table = 'users';
