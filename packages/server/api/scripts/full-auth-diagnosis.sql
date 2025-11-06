-- Full Authentication Diagnosis
-- This checks all the requirements for login to succeed

-- 1. Check user_identity (password and verification)
SELECT 
    '1. user_identity' as check_name,
    "id" as identity_id,
    "email",
    "verified",
    CASE WHEN "password" LIKE '$2%' THEN '✅ Valid bcrypt' ELSE '❌ Invalid format' END as password_status
FROM "user_identity" 
WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';

-- 2. Check user record exists and status
SELECT 
    '2. user table' as check_name,
    u."id" as user_id,
    u."identityId",
    u."platformId",
    u."status",
    CASE WHEN u."status" = 'ACTIVE' THEN '✅ Active' ELSE '❌ Inactive' END as status_check
FROM "user" u
INNER JOIN "user_identity" ui ON u."identityId" = ui."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 3. Check platform exists and is owned by user
SELECT 
    '3. platform ownership' as check_name,
    p."id" as platform_id,
    p."ownerId",
    u."id" as user_id,
    CASE WHEN p."ownerId" = u."id" THEN '✅ Owned by user' ELSE '❌ Not owned by user' END as ownership_check
FROM "user_identity" ui
INNER JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "platform" p ON p."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 4. Check if user has at least one project
SELECT 
    '4. project exists' as check_name,
    COUNT(*) as project_count,
    CASE WHEN COUNT(*) > 0 THEN '✅ Has projects' ELSE '❌ No projects' END as project_check
FROM "user_identity" ui
INNER JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "project" pr ON pr."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 5. Check if platform can be found via getPersonalPlatformIdForIdentity
-- This is the function that finds the platform ID for login
SELECT 
    '5. platform lookup' as check_name,
    ui."id" as identity_id,
    u."id" as user_id,
    p."id" as platform_id,
    CASE WHEN p."id" IS NOT NULL THEN '✅ Platform found' ELSE '❌ No platform' END as platform_lookup
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id" AND u."status" = 'ACTIVE'
LEFT JOIN "platform" p ON p."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 6. Comprehensive check - everything needed for login
SELECT 
    '6. comprehensive' as check_name,
    ui."email",
    ui."verified" as identity_verified,
    u."id" IS NOT NULL as user_exists,
    u."status" = 'ACTIVE' as user_active,
    p."id" IS NOT NULL as platform_exists,
    (SELECT COUNT(*) FROM "project" WHERE "ownerId" = u."id") > 0 as has_projects,
    CASE 
        WHEN ui."verified" = true 
            AND u."id" IS NOT NULL 
            AND u."status" = 'ACTIVE'
            AND p."id" IS NOT NULL
            AND (SELECT COUNT(*) FROM "project" WHERE "ownerId" = u."id") > 0
        THEN '✅ ALL CHECKS PASS'
        ELSE '❌ SOME CHECKS FAILED'
    END as overall_status
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "platform" p ON p."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

