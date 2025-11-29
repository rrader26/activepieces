-- Complete fix for admin@activepieces.com login issues
-- This script will diagnose and fix common login problems

-- Step 1: Check current state
SELECT 
    '=== CURRENT STATE ===' as step,
    ui."id" as identity_id,
    ui."email" as actual_email,
    ui."verified",
    ui."firstName",
    ui."lastName",
    ui."password" IS NOT NULL as has_password,
    CASE 
        WHEN ui."password" LIKE '$2%' THEN '✅ Valid bcrypt format'
        WHEN ui."password" IS NULL THEN '❌ NULL password'
        ELSE '❌ Invalid format'
    END as password_format,
    CASE 
        WHEN ui."password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu' 
        THEN '✅ MATCHES admin123' 
        ELSE '❌ Different hash' 
    END as password_match,
    u."id" as user_id,
    u."status" as user_status,
    p."id" as platform_id
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "platform" p ON p."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = LOWER(TRIM('admin@activepieces.com'));

-- Step 2: Fix password and verification
-- RUN THIS COMMAND to fix the password:
UPDATE "user_identity"
SET 
    "password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu',
    "verified" = true
WHERE LOWER(TRIM("email")) = LOWER(TRIM('admin@activepieces.com'));

-- Step 3: Verify the fix
-- SELECT 
--     '=== AFTER FIX ===' as step,
--     ui."email",
--     ui."verified",
--     CASE 
--         WHEN ui."password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu' 
--         THEN '✅ Password matches admin123' 
--         ELSE '❌ Password does NOT match admin123'
--     END as password_check
-- FROM "user_identity" ui
-- WHERE LOWER(TRIM(ui."email")) = LOWER(TRIM('admin@activepieces.com'));

-- Step 4: Check if user exists (if Step 1 shows no user_id, you may need to create one)
-- This is more complex and may require API calls, but you can check:
SELECT 
    '=== USER CHECK ===' as step,
    COUNT(*) as user_count
FROM "user" u
INNER JOIN "user_identity" ui ON u."identityId" = ui."id"
WHERE LOWER(TRIM(ui."email")) = LOWER(TRIM('admin@activepieces.com'));

-- Step 5: Check for email variations (case/whitespace issues)
SELECT 
    '=== EMAIL VARIATIONS ===' as step,
    ui."email" as actual_email,
    LOWER(TRIM(ui."email")) as normalized_email,
    ui."verified",
    ui."id" as identity_id
FROM "user_identity" ui
WHERE ui."email" ILIKE '%admin@activepieces.com%';

