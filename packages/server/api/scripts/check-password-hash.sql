-- Check if the password hash matches what you set
SELECT 
    "email",
    "verified",
    "password" as current_hash,
    CASE 
        WHEN "password" = '$2b$10$VWph6QL3yDJ2ciFoPKmIbey19C63LET9GrZA0h3vqch05QY47kDZ6' 
        THEN '✅ MATCHES YOUR UPDATE' 
        ELSE '❌ Different - UPDATE may not have worked' 
    END as hash_match_status,
    CASE 
        WHEN "password" LIKE '$2%' THEN '✅ Valid bcrypt format'
        WHEN "password" LIKE '$scrypt$%' THEN 'Scrypt format'
        ELSE '❌ Unknown format'
    END as hash_format,
    LENGTH("password") as hash_length
FROM "user_identity" 
WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';

