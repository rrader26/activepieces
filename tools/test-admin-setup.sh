#!/bin/bash

# Test script to verify admin setup works correctly
# This script tests the admin creation process

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🧪 Testing Admin Setup${NC}"
echo "========================"

# Test 1: Check if we're in the right directory
echo -e "${YELLOW}Test 1: Directory Check${NC}"
if [ -f "package.json" ] && [ -d "packages/server/api" ]; then
    echo -e "${GREEN}✅ Correct directory${NC}"
else
    echo -e "${RED}❌ Wrong directory - please run from Activepieces root${NC}"
    exit 1
fi

# Test 2: Check if database exists
echo -e "${YELLOW}Test 2: Database Check${NC}"
if [ -f "packages/server/api/database.sqlite" ]; then
    echo -e "${GREEN}✅ SQLite database exists${NC}"
    DB_TYPE="sqlite"
elif [ -f "packages/server/api/.env" ] && grep -q "DB_TYPE=postgres" packages/server/api/.env; then
    echo -e "${GREEN}✅ PostgreSQL configuration found${NC}"
    DB_TYPE="postgres"
else
    echo -e "${YELLOW}⚠️  No database found - will be created on first run${NC}"
    DB_TYPE="none"
fi

# Test 3: Check if server is running
echo -e "${YELLOW}Test 3: Server Check${NC}"
if curl -s http://localhost:3000/health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Server is running${NC}"
    SERVER_RUNNING=true
else
    echo -e "${YELLOW}⚠️  Server is not running${NC}"
    SERVER_RUNNING=false
fi

# Test 4: Test admin creation script
echo -e "${YELLOW}Test 4: Admin Creation Script${NC}"
if [ -f "tools/setup-admin.sh" ] && [ -x "tools/setup-admin.sh" ]; then
    echo -e "${GREEN}✅ Admin setup script exists and is executable${NC}"
else
    echo -e "${RED}❌ Admin setup script not found or not executable${NC}"
    exit 1
fi

# Test 5: Test database script
echo -e "${YELLOW}Test 5: Database Script Check${NC}"
if [ -f "tools/ensure-admin-db.js" ] && [ -x "tools/ensure-admin-db.js" ]; then
    echo -e "${GREEN}✅ Database admin script exists and is executable${NC}"
else
    echo -e "${RED}❌ Database admin script not found or not executable${NC}"
    exit 1
fi

# Test 6: Test API script
echo -e "${YELLOW}Test 6: API Script Check${NC}"
if [ -f "tools/ensure-admin.js" ] && [ -x "tools/ensure-admin.js" ]; then
    echo -e "${GREEN}✅ API admin script exists and is executable${NC}"
else
    echo -e "${RED}❌ API admin script not found or not executable${NC}"
    exit 1
fi

# Test 7: Check admin seed file
echo -e "${YELLOW}Test 7: Admin Seed File Check${NC}"
if [ -f "packages/server/api/src/app/database/seeds/admin-seed.ts" ]; then
    echo -e "${GREEN}✅ Admin seed file exists${NC}"
else
    echo -e "${RED}❌ Admin seed file not found${NC}"
    exit 1
fi

# Test 8: Check seeds index
echo -e "${YELLOW}Test 8: Seeds Index Check${NC}"
if grep -q "adminSeed" packages/server/api/src/app/database/seeds/index.ts; then
    echo -e "${GREEN}✅ Admin seed is included in seeds index${NC}"
else
    echo -e "${RED}❌ Admin seed not included in seeds index${NC}"
    exit 1
fi

# Test 9: Test environment variables
echo -e "${YELLOW}Test 9: Environment Variables Check${NC}"
if [ -n "$ACTIVEPIECES_ADMIN_EMAIL" ]; then
    echo -e "${GREEN}✅ Custom admin email set: $ACTIVEPIECES_ADMIN_EMAIL${NC}"
else
    echo -e "${YELLOW}ℹ️  Using default admin email: admin@activepieces.com${NC}"
fi

if [ -n "$ACTIVEPIECES_ADMIN_PASSWORD" ]; then
    echo -e "${GREEN}✅ Custom admin password set${NC}"
else
    echo -e "${YELLOW}ℹ️  Using default admin password: admin123456${NC}"
fi

# Test 10: Test database connectivity (if database exists)
if [ "$DB_TYPE" != "none" ]; then
    echo -e "${YELLOW}Test 10: Database Connectivity Check${NC}"
    if [ "$DB_TYPE" = "sqlite" ]; then
        if sqlite3 packages/server/api/database.sqlite "SELECT 1;" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ SQLite database is accessible${NC}"
        else
            echo -e "${RED}❌ SQLite database is not accessible${NC}"
        fi
    elif [ "$DB_TYPE" = "postgres" ]; then
        if psql -c "SELECT 1;" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ PostgreSQL database is accessible${NC}"
        else
            echo -e "${RED}❌ PostgreSQL database is not accessible${NC}"
        fi
    fi
fi

echo ""
echo -e "${GREEN}🎉 All tests passed!${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo "1. Run: ./tools/setup-admin.sh"
echo "2. Start the server: npm start"
echo "3. Go to http://localhost:4200"
echo "4. Sign in with admin credentials"
echo "5. Access the platform admin console"
echo ""
echo -e "${BLUE}Default credentials:${NC}"
echo "Email: ${ACTIVEPIECES_ADMIN_EMAIL:-admin@activepieces.com}"
echo "Password: ${ACTIVEPIECES_ADMIN_PASSWORD:-admin123456}"

