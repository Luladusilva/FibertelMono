
-- List all triggers on auth.users
SELECT 
    event_object_schema as table_schema,
    event_object_table as table_name,
    trigger_name,
    event_manipulation as event,
    action_timing as activation,
    action_statement as definition
FROM information_schema.triggers
WHERE event_object_table = 'users'
AND event_object_schema = 'auth';

-- List source code of functions called by these triggers
SELECT 
    p.proname as function_name,
    pg_get_functiondef(p.oid) as definition
FROM pg_proc p
JOIN pg_namespace n ON p.proname = n.nspname
WHERE p.proname IN (
    SELECT DISTINCT
        substring(action_statement from 'EXECUTE FUNCTION ([\w\.]+)\(')
    FROM information_schema.triggers
    WHERE event_object_table = 'users'
    AND event_object_schema = 'auth'
);
