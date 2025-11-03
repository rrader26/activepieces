-- List all user accounts in the database
SELECT 
    ui."email",
    ui."verified",
    ui."firstName",
    ui."lastName",
    ui."created",
    u."status" as user_status,
    u."platformRole",
    CASE 
        WHEN "password" LIKE '$2%' THEN '✅ bcrypt (can reset)'
        WHEN "password" LIKE '$scrypt$%' THEN 'scrypt (Firebase)'
        ELSE '❌ Unknown format'
    END as password_status
FROM "user_identity" ui
LEFT JOIN "user" u ON u."identityId" = ui."id"
ORDER BY ui."created" DESC;

