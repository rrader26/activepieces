-- Verify the current password hash in the database
SELECT 
    "email",
    "verified",
    "password" as current_hash,
    CASE 
        WHEN "password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu' 
        THEN '✅ MATCHES admin123' 
        ELSE '❌ Different hash' 
    END as hash_match,
    CASE 
        WHEN "password" LIKE '$2%' THEN '✅ Valid bcrypt format'
        ELSE '❌ Invalid format'
    END as format_check
FROM "user_identity" 
WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';

