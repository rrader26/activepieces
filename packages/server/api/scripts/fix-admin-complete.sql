-- Complete fix for admin@activepieces.com
-- This script fixes ALL potential issues at once

-- Step 1: Fix email (normalize to lowercase, trim whitespace)
-- Step 2: Fix password hash
-- Step 3: Ensure verified = true
UPDATE "user_identity"
SET 
    "email" = LOWER(TRIM("email")),
    "password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu',
    "verified" = true
WHERE LOWER(TRIM("email")) = 'admin@activepieces.com'
   OR "email" ILIKE '%admin@activepieces.com%';

-- Verify the fix
SELECT 
    '=== VERIFICATION ===' as step,
    ui."id",
    ui."email" as stored_email,
    LOWER(TRIM(ui."email")) as normalized_email,
    ui."verified",
    CASE 
        WHEN ui."password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu' 
        THEN '✅ Password matches admin123' 
        ELSE '❌ Password does NOT match'
    END as password_check,
    CASE 
        WHEN LOWER(TRIM(ui."email")) = 'admin@activepieces.com' 
        THEN '✅ Email will be found'
        ELSE '❌ Email lookup will fail'
    END as email_lookup_check
FROM "user_identity" ui
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

