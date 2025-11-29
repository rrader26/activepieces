-- Query to check all public templates in the database
-- This should show templates from ALL platforms that have isPublic = true

SELECT 
    cft.id,
    cft.name,
    cft."platformId",
    cft."isPublic",
    cft."type",
    cft."created",
    u.email as "authorEmail",
    COALESCE(
        NULLIF(TRIM(u."firstName" || ' ' || u."lastName"), ''),
        u.email,
        ''
    ) as "authorName"
FROM custom_flow_template cft
LEFT JOIN "user" u ON cft."userId" = u.id
WHERE cft."isPublic" = true 
  AND cft."type" = 'PLATFORM'
ORDER BY cft.created DESC;

-- Count templates by platform
SELECT 
    "platformId",
    COUNT(*) as "public_template_count"
FROM custom_flow_template
WHERE "isPublic" = true 
  AND "type" = 'PLATFORM'
GROUP BY "platformId"
ORDER BY "public_template_count" DESC;

-- Check all templates (including private ones) to see their isPublic status
SELECT 
    cft.id,
    cft.name,
    cft."platformId",
    cft."isPublic",
    cft."type",
    u.email as "authorEmail"
FROM custom_flow_template cft
LEFT JOIN "user" u ON cft."userId" = u.id
WHERE cft."type" = 'PLATFORM'
ORDER BY cft."isPublic" DESC, cft.created DESC;

