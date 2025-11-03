-- Check pre-upgrade account issues
-- Run these queries to diagnose the account that existed before upgrade

-- 1. Check if user_identity was created by migration
SELECT 
    'Migration check' as check_type,
    "id",
    "email",
    "verified",
    "created",
    SUBSTRING("password", 1, 20) || '...' as hash_prefix,
    CASE 
        WHEN "password" LIKE '$2%' THEN '✅ bcrypt format'
        WHEN "password" LIKE '$scrypt$%' THEN 'scrypt format (Firebase)'
        ELSE '❌ Unknown format'
    END as hash_type,
    LENGTH("password") as hash_length
FROM "user_identity" 
WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';

-- 2. Check if user record exists and is linked
SELECT 
    'User linkage' as check_type,
    u."id" as user_id,
    u."identityId",
    ui."id" as identity_id,
    ui."email",
    ui."verified",
    u."status",
    u."platformRole",
    u."platformId"
FROM "user" u
FULL OUTER JOIN "user_identity" ui ON u."identityId" = ui."id"
WHERE LOWER(TRIM(COALESCE(ui."email", ''))) = 'admin@activepieces.com'
   OR EXISTS (
       SELECT 1 FROM "user_identity" ui2 
       WHERE LOWER(TRIM(ui2."email")) = 'admin@activepieces.com' 
       AND ui2."id" = u."identityId"
   );

-- 3. Check for orphaned records (identity without user, or user without identity)
SELECT 
    'Orphaned records' as check_type,
    CASE 
        WHEN ui."id" IS NULL THEN 'User exists but no identity'
        WHEN u."id" IS NULL THEN 'Identity exists but no user'
        ELSE '✅ Linked correctly'
    END as status,
    ui."email"
FROM "user_identity" ui
FULL OUTER JOIN "user" u ON u."identityId" = ui."id"
WHERE LOWER(TRIM(COALESCE(ui."email", ''))) = 'admin@activepieces.com';

-- 4. Check platform and project
SELECT 
    'Platform/Project' as check_type,
    p."id" as platform_id,
    pr."id" as project_id,
    pr."displayName" as project_name
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "platform" p ON p."ownerId" = u."id"
LEFT JOIN "project" pr ON pr."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 5. Check if email exists with different case
SELECT 
    'Email variations' as check_type,
    "email" as actual_email,
    LOWER(TRIM("email")) as normalized_email,
    "verified"
FROM "user_identity"
WHERE "email" ILIKE '%admin@activepieces.com%';

-- FIXES:
-- If verified is false:
-- UPDATE "user_identity" SET "verified" = true WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';

-- If user doesn't exist, you may need to manually create it or re-run signup
-- (this is complex and may require API calls or app logic)

