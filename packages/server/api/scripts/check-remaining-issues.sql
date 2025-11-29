-- Check remaining issues after password is confirmed correct
-- Run this to identify what else might be causing 401

-- 1. Check email normalization (code uses email.toLowerCase().trim())
SELECT 
    'Email Normalization' as check_type,
    ui."id",
    ui."email" as stored_email,
    LOWER(TRIM(ui."email")) as normalized_email,
    CASE 
        WHEN LOWER(TRIM(ui."email")) = 'admin@activepieces.com' 
        THEN '✅ Will be found by lookup'
        ELSE '❌ Will NOT be found - email needs normalization'
    END as lookup_status
FROM "user_identity" ui
WHERE ui."email" ILIKE '%admin@activepieces.com%';

-- 2. Check verification status
SELECT 
    'Verification Status' as check_type,
    ui."id",
    ui."email",
    ui."verified",
    CASE 
        WHEN ui."verified" = true 
        THEN '✅ Verified (OK)'
        ELSE '❌ NOT VERIFIED - This causes EMAIL_IS_NOT_VERIFIED error'
    END as status
FROM "user_identity" ui
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 3. Check user exists and is ACTIVE
SELECT 
    'User Status' as check_type,
    u."id" as user_id,
    u."status",
    u."platformId",
    ui."email",
    CASE 
        WHEN u."status" = 'ACTIVE' 
        THEN '✅ User is ACTIVE'
        WHEN u."status" = 'INACTIVE'
        THEN '❌ User is INACTIVE - This causes USER_IS_INACTIVE error'
        ELSE '⚠️ Unknown status: ' || u."status"
    END as user_status
FROM "user" u
INNER JOIN "user_identity" ui ON u."identityId" = ui."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 4. Check platform exists
SELECT 
    'Platform Check' as check_type,
    p."id" as platform_id,
    p."ownerId",
    u."id" as user_id,
    ui."email",
    CASE 
        WHEN p."id" IS NOT NULL 
        THEN '✅ Platform exists'
        ELSE '❌ Platform MISSING - This causes AUTHENTICATION error (No platform found)'
    END as platform_status
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "platform" p ON p."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 5. Check project exists (user needs at least one project)
SELECT 
    'Project Check' as check_type,
    COUNT(pr."id") as project_count,
    ui."email",
    CASE 
        WHEN COUNT(pr."id") > 0 
        THEN '✅ User has ' || COUNT(pr."id") || ' project(s)'
        ELSE '⚠️ User has NO projects - May cause issues'
    END as project_status
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "project" pr ON pr."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com'
GROUP BY ui."id", ui."email";

-- 6. FIX: Normalize email if needed
-- Uncomment if email lookup shows it won't be found:
/*
UPDATE "user_identity"
SET "email" = LOWER(TRIM("email"))
WHERE "email" ILIKE '%admin@activepieces.com%';
*/

-- 7. FIX: Ensure verified = true
-- Uncomment if verification shows false:
/*
UPDATE "user_identity"
SET "verified" = true
WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';
*/

-- 8. FIX: Ensure user is ACTIVE
-- Uncomment if user status shows INACTIVE:
/*
UPDATE "user"
SET "status" = 'ACTIVE'
WHERE "id" IN (
    SELECT u."id"
    FROM "user" u
    INNER JOIN "user_identity" ui ON u."identityId" = ui."id"
    WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com'
);
*/

