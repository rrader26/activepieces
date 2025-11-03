-- Complete Login Diagnosis for admin@activepieces.com
-- Run these queries in order to diagnose login issues

-- 1. Check user_identity table (password and verification)
SELECT 
    'user_identity' as table_name,
    "id" as identity_id,
    "email",
    "verified",
    "firstName",
    "lastName",
    CASE 
        WHEN "password" LIKE '$2%' THEN 'bcrypt'
        WHEN "password" LIKE '$scrypt$%' THEN 'scrypt'
        ELSE 'unknown'
    END as hash_type,
    SUBSTRING("password", 1, 30) || '...' as password_hash,
    CASE 
        WHEN "password" = '$2b$10$VWph6QL3yDJ2ciFoPKmIbey19C63LET9GrZA0h3vqch05QY47kDZ6' THEN '✅ MATCHES YOUR HASH'
        ELSE '❌ Different hash'
    END as hash_match
FROM "user_identity" 
WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';

-- 2. Check user table (must exist and be linked)
SELECT 
    'user' as table_name,
    u."id" as user_id,
    u."identityId",
    u."platformId",
    u."status",
    u."platformRole",
    ui."email"
FROM "user" u
INNER JOIN "user_identity" ui ON u."identityId" = ui."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 3. Check platform table (must exist)
SELECT 
    'platform' as table_name,
    p."id" as platform_id,
    p."ownerId",
    u."id" as user_id,
    ui."email"
FROM "platform" p
INNER JOIN "user" u ON p."ownerId" = u."id"
INNER JOIN "user_identity" ui ON u."identityId" = ui."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 4. Check projects (user must have at least one project)
SELECT 
    'project' as table_name,
    pr."id" as project_id,
    pr."displayName",
    pr."ownerId",
    ui."email"
FROM "project" pr
INNER JOIN "user" u ON pr."ownerId" = u."id"
INNER JOIN "user_identity" ui ON u."identityId" = ui."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- 5. FIXES (run these if needed):
-- Fix 1: Verify the account
-- UPDATE "user_identity" SET "verified" = true WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';

-- Fix 2: If user doesn't exist, check if identity exists first
-- SELECT "id", "email" FROM "user_identity" WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';
-- Then create user and platform if needed (more complex, may need app logic)

