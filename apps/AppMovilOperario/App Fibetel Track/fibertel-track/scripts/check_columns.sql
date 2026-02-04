
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_schema = 'cerlum' 
AND table_name = 'auth_users';
