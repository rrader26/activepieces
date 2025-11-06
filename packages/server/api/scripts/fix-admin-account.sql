-- First, verify the current state of admin@activepieces.com
SELECT 
    'Current State' as check_type,
    ui."email",
    ui."verified",
    ui."firstName",
    ui."lastName",
    u."status" as user_status,
    u."id" as user_id,
    p."id" as platform_id,
    CASE 
        WHEN ui."password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu' 
        THEN '✅ Password matches admin123' 
        ELSE '❌ Password does NOT match admin123'
    END as password_check
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id"
LEFT JOIN "platform" p ON p."ownerId" = u."id"
WHERE LOWER(TRIM(ui."email")) = 'admin@activepieces.com';

-- If password doesn't match, run this to update it:
-- UPDATE "user_identity"
-- SET "password" = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu',
--     "verified" = true
-- WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';

