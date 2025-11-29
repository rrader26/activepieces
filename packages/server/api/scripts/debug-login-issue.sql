-- Comprehensive diagnostic for login 401 errors
-- Run each section to identify the issue

-- ============================================
-- 1. VERIFY PASSWORD HASH WAS UPDATED
-- ============================================
SELECT 
    'Password Hash Check' as check_type,
    ui."id" as identity_id,
    ui."email",
    ui."password" as current_hash,
    CASE 
        WHEN ui."password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu' 
        THEN '✅ CORRECT - Matches admin123' 
        ELSE '❌ WRONG - Does not match admin123'
    END as password_status,
    CASE 
        WHEN ui."password" LIKE '$2%' THEN '✅ Valid bcrypt'
        WHEN ui."password" IS NULL THEN '❌ NULL password'
        ELSE '❌ Invalid format'
    END as hash_format
FROM "user_identity" ui
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- ============================================
-- 2. CHECK EMAIL LOOKUP (case/whitespace)
-- ============================================
-- The code uses: email.toLowerCase().trim()
-- So we need to check if the stored email matches
SELECT 
    'Email Lookup Check' as check_type,
    ui."id",
    ui."email" as stored_email,
    LOWER(TRIM(ui."email")) as normalized_email,
    CASE 
        WHEN LOWER(TRIM(ui."email")) = 'admin@activepieces.com' 
        THEN '✅ Will be found'
        ELSE '❌ Will NOT be found (case/whitespace issue)'
    END as lookup_status
FROM "user_identity" ui
WHERE ui."email" ILIKE '%admin@activepieces.com%';

-- ============================================
-- 3. CHECK VERIFICATION STATUS
-- ============================================
SELECT 
    'Verification Check' as check_type,
    ui."id",
    ui."email",
    ui."verified",
    CASE 
        WHEN ui."verified" = true 
        THEN '✅ Verified'
        ELSE '❌ NOT VERIFIED - This will cause 401'
    END as verification_status
FROM "user_identity" ui
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- ============================================
-- 4. CHECK USER EXISTS AND IS ACTIVE
-- ============================================
SELECT 
    'User Status Check' as check_type,
    u."id" as user_id,
    u."status",
    u."platformId",
    ui."email",
    CASE 
        WHEN u."status" = 'ACTIVE' 
        THEN '✅ User is ACTIVE'
        ELSE '❌ User is NOT ACTIVE - This will cause issues'
    END as user_status_check
FROM "user" u
INNER JOIN "user_identity" ui ON u."identityId" = ui."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- ============================================
-- 5. CHECK PLATFORM EXISTS
-- ============================================
SELECT 
    'Platform Check' as check_type,
    p."id" as platform_id,
    p."ownerId",
    u."id" as user_id,
    ui."email",
    CASE 
        WHEN p."id" IS NOT NULL 
        THEN '✅ Platform exists'
        ELSE '❌ Platform MISSING - This will cause AUTHENTICATION error'
    END as platform_status
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "platform" p ON p."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- ============================================
-- 6. CHECK PROJECT EXISTS
-- ============================================
SELECT 
    'Project Check' as check_type,
    pr."id" as project_id,
    pr."displayName",
    pr."ownerId",
    u."id" as user_id,
    ui."email",
    CASE 
        WHEN pr."id" IS NOT NULL 
        THEN '✅ Project exists'
        ELSE '❌ Project MISSING - User may not be able to login'
    END as project_status
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "project" pr ON pr."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- ============================================
-- 7. COMPLETE FIX (if password is wrong)
-- ============================================
-- Uncomment and run this if password hash doesn't match:
/*
UPDATE "user_identity"
SET 
    "email" = LOWER(TRIM("email")),  -- Normalize email
    "password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu',
    "verified" = true
WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';
*/

-- ============================================
-- 8. VERIFY AFTER FIX
-- ============================================
SELECT 
    'Final Verification' as check_type,
    ui."email",
    ui."verified",
    CASE 
        WHEN ui."password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu' 
        THEN '✅ Password correct'
        ELSE '❌ Password still wrong'
    END as password_check,
    CASE 
        WHEN ui."verified" = true 
        THEN '✅ Verified'
        ELSE '❌ Not verified'
    END as verified_check
FROM "user_identity" ui
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

