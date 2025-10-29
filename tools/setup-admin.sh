#!/bin/bash

# Setup script to ensure default admin account exists in Activepieces
# This script handles multiple scenarios and provides clear instructions

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DEFAULT_ADMIN_EMAIL=${ACTIVEPIECES_ADMIN_EMAIL:-"admin@activepieces.com"}
DEFAULT_ADMIN_PASSWORD=${ACTIVEPIECES_ADMIN_PASSWORD:-"admin123456"}
DEFAULT_ADMIN_FIRST_NAME=${ACTIVEPIECES_ADMIN_FIRST_NAME:-"Admin"}
DEFAULT_ADMIN_LAST_NAME=${ACTIVEPIECES_ADMIN_LAST_NAME:-"User"}

echo -e "${BLUE}🔧 Activepieces Admin Setup${NC}"
echo "=================================="

# Check if we're in the right directory
if [ ! -f "package.json" ] || [ ! -d "packages/server/api" ]; then
    echo -e "${RED}❌ Please run this script from the Activepieces root directory${NC}"
    exit 1
fi

# Function to check if server is running
check_server() {
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        return 0
    else
        return 1
    fi
}

# Function to wait for server
wait_for_server() {
    echo -e "${YELLOW}⏳ Waiting for server to be ready...${NC}"
    local max_attempts=30
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if check_server; then
            echo -e "${GREEN}✅ Server is ready${NC}"
            return 0
        fi
        echo -e "${YELLOW}⏳ Attempt $attempt/$max_attempts - Server not ready yet...${NC}"
        sleep 2
        ((attempt++))
    done
    
    echo -e "${RED}❌ Server did not start within expected time${NC}"
    return 1
}

# Function to create admin via API
create_admin_api() {
    echo -e "${BLUE}📝 Creating admin user via API...${NC}"
    
    local response=$(curl -s -w "%{http_code}" -o /tmp/admin_response.json \
        -X POST http://localhost:3000/v1/authentication/sign-up \
        -H "Content-Type: application/json" \
        -d "{
            \"email\": \"$DEFAULT_ADMIN_EMAIL\",
            \"password\": \"$DEFAULT_ADMIN_PASSWORD\",
            \"firstName\": \"$DEFAULT_ADMIN_FIRST_NAME\",
            \"lastName\": \"$DEFAULT_ADMIN_LAST_NAME\",
            \"trackEvents\": false,
            \"platformId\": null,
            \"newsLetter\": false,
            \"provider\": \"EMAIL\"
        }")
    
    local http_code="${response: -3}"
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
        echo -e "${GREEN}✅ Admin user created successfully via API!${NC}"
        return 0
    elif [ "$http_code" = "409" ] || [ "$http_code" = "400" ]; then
        # Check if it's a duplicate error
        if grep -q "already exists\|duplicate" /tmp/admin_response.json 2>/dev/null; then
            echo -e "${YELLOW}ℹ️  Admin user already exists${NC}"
            return 0
        else
            echo -e "${RED}❌ Failed to create admin user: $(cat /tmp/admin_response.json)${NC}"
            return 1
        fi
    else
        echo -e "${RED}❌ Failed to create admin user (HTTP $http_code): $(cat /tmp/admin_response.json)${NC}"
        return 1
    fi
}

# Function to create admin via database (SQLite)
create_admin_sqlite() {
    echo -e "${BLUE}📝 Creating admin user in SQLite database...${NC}"
    
    local db_path="packages/server/api/database.sqlite"
    
    if [ ! -f "$db_path" ]; then
        echo -e "${RED}❌ Database file not found: $db_path${NC}"
        echo -e "${YELLOW}💡 Please run 'npm start' first to create the database${NC}"
        return 1
    fi
    
    # Generate unique IDs
    local user_id=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-12)
    local platform_id=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-12)
    local project_id=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-12)
    local identity_id=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-12)
    local now=$(date -u +"%Y-%m-%dT%H:%M:%S.%3NZ")
    
    # Hash password (simple hash for demo)
    local hashed_password=$(echo -n "$DEFAULT_ADMIN_PASSWORD" | sha256sum | cut -d' ' -f1)
    
    # Check if user already exists
    local user_count=$(sqlite3 "$db_path" "SELECT COUNT(*) FROM user WHERE email = '$DEFAULT_ADMIN_EMAIL';")
    
    if [ "$user_count" -gt 0 ]; then
        echo -e "${YELLOW}ℹ️  Admin user already exists in database${NC}"
        return 0
    fi
    
    # Create admin user
    sqlite3 "$db_path" "INSERT OR IGNORE INTO user_identity (id, email, password, firstName, lastName, verified, created, updated) VALUES ('$identity_id', '$DEFAULT_ADMIN_EMAIL', '$hashed_password', '$DEFAULT_ADMIN_FIRST_NAME', '$DEFAULT_ADMIN_LAST_NAME', 1, '$now', '$now');"
    sqlite3 "$db_path" "INSERT OR IGNORE INTO user (id, email, firstName, lastName, platformRole, platformId, identityId, status, created, updated) VALUES ('$user_id', '$DEFAULT_ADMIN_EMAIL', '$DEFAULT_ADMIN_FIRST_NAME', '$DEFAULT_ADMIN_LAST_NAME', 'ADMIN', '$platform_id', '$identity_id', 'ACTIVE', '$now', '$now');"
    sqlite3 "$db_path" "INSERT OR IGNORE INTO platform (id, name, ownerId, created, updated) VALUES ('$platform_id', '$DEFAULT_ADMIN_FIRST_NAME''s Platform', '$user_id', '$now', '$now');"
    sqlite3 "$db_path" "INSERT OR IGNORE INTO project (id, displayName, ownerId, platformId, created, updated) VALUES ('$project_id', '$DEFAULT_ADMIN_FIRST_NAME''s Project', '$user_id', '$platform_id', '$now', '$now');"
    sqlite3 "$db_path" "UPDATE user SET platformId = '$platform_id' WHERE id = '$user_id';"
    
    echo -e "${GREEN}✅ Admin user created successfully in SQLite database!${NC}"
    return 0
}

# Function to create admin via database (PostgreSQL)
create_admin_postgres() {
    echo -e "${BLUE}📝 Creating admin user in PostgreSQL database...${NC}"
    
    # Generate unique IDs
    local user_id=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-12)
    local platform_id=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-12)
    local project_id=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-12)
    local identity_id=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-12)
    local now=$(date -u +"%Y-%m-%dT%H:%M:%S.%3NZ")
    
    # Hash password (simple hash for demo)
    local hashed_password=$(echo -n "$DEFAULT_ADMIN_PASSWORD" | sha256sum | cut -d' ' -f1)
    
    # Check if user already exists
    local user_count=$(psql -t -c "SELECT COUNT(*) FROM \"user\" WHERE email = '$DEFAULT_ADMIN_EMAIL';" | tr -d ' ')
    
    if [ "$user_count" -gt 0 ]; then
        echo -e "${YELLOW}ℹ️  Admin user already exists in database${NC}"
        return 0
    fi
    
    # Create admin user
    psql -c "INSERT INTO user_identity (id, email, password, \"firstName\", \"lastName\", verified, created, updated) VALUES ('$identity_id', '$DEFAULT_ADMIN_EMAIL', '$hashed_password', '$DEFAULT_ADMIN_FIRST_NAME', '$DEFAULT_ADMIN_LAST_NAME', true, '$now', '$now') ON CONFLICT (email) DO NOTHING;"
    psql -c "INSERT INTO \"user\" (id, email, \"firstName\", \"lastName\", \"platformRole\", \"platformId\", \"identityId\", status, created, updated) VALUES ('$user_id', '$DEFAULT_ADMIN_EMAIL', '$DEFAULT_ADMIN_FIRST_NAME', '$DEFAULT_ADMIN_LAST_NAME', 'ADMIN', '$platform_id', '$identity_id', 'ACTIVE', '$now', '$now') ON CONFLICT (email) DO NOTHING;"
    psql -c "INSERT INTO platform (id, name, \"ownerId\", created, updated) VALUES ('$platform_id', '$DEFAULT_ADMIN_FIRST_NAME''s Platform', '$user_id', '$now', '$now') ON CONFLICT (id) DO NOTHING;"
    psql -c "INSERT INTO project (id, \"displayName\", \"ownerId\", \"platformId\", created, updated) VALUES ('$project_id', '$DEFAULT_ADMIN_FIRST_NAME''s Project', '$user_id', '$platform_id', '$now', '$now') ON CONFLICT (id) DO NOTHING;"
    psql -c "UPDATE \"user\" SET \"platformId\" = '$platform_id' WHERE id = '$user_id';"
    
    echo -e "${GREEN}✅ Admin user created successfully in PostgreSQL database!${NC}"
    return 0
}

# Function to detect database type
detect_database() {
    if [ -f "packages/server/api/.env" ]; then
        local db_type=$(grep "^DB_TYPE=" packages/server/api/.env | cut -d'=' -f2 | tr -d ' ')
        if [ -n "$db_type" ]; then
            echo "$db_type"
            return 0
        fi
    fi
    
    # Default to SQLite if no config found
    if [ -f "packages/server/api/database.sqlite" ]; then
        echo "sqlite"
    else
        echo "unknown"
    fi
}

# Main execution
main() {
    echo -e "${BLUE}📋 Configuration:${NC}"
    echo "   Email: $DEFAULT_ADMIN_EMAIL"
    echo "   Password: $DEFAULT_ADMIN_PASSWORD"
    echo "   Name: $DEFAULT_ADMIN_FIRST_NAME $DEFAULT_ADMIN_LAST_NAME"
    echo ""
    
    # Check if server is running
    if check_server; then
        echo -e "${GREEN}✅ Server is running${NC}"
        
        # Try API approach first
        if create_admin_api; then
            echo ""
            echo -e "${GREEN}🎉 Admin account setup complete!${NC}"
            echo ""
            echo -e "${BLUE}You can now:${NC}"
            echo "1. Go to http://localhost:4200"
            echo "2. Sign in with the credentials above"
            echo "3. Access the platform admin console"
            exit 0
        else
            echo -e "${YELLOW}⚠️  API approach failed, trying database approach...${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  Server is not running, trying database approach...${NC}"
    fi
    
    # Try database approach
    local db_type=$(detect_database)
    echo -e "${BLUE}🗄️  Detected database type: $db_type${NC}"
    
    case $db_type in
        "sqlite"|"sqlite3")
            if create_admin_sqlite; then
                echo ""
                echo -e "${GREEN}🎉 Admin account setup complete!${NC}"
                echo ""
                echo -e "${BLUE}Next steps:${NC}"
                echo "1. Start the server: npm start"
                echo "2. Go to http://localhost:4200"
                echo "3. Sign in with the credentials above"
                echo "4. Access the platform admin console"
            else
                echo -e "${RED}❌ Failed to create admin account${NC}"
                exit 1
            fi
            ;;
        "postgres"|"postgresql")
            if create_admin_postgres; then
                echo ""
                echo -e "${GREEN}🎉 Admin account setup complete!${NC}"
                echo ""
                echo -e "${BLUE}Next steps:${NC}"
                echo "1. Start the server: npm start"
                echo "2. Go to http://localhost:4200"
                echo "3. Sign in with the credentials above"
                echo "4. Access the platform admin console"
            else
                echo -e "${RED}❌ Failed to create admin account${NC}"
                exit 1
            fi
            ;;
        *)
            echo -e "${RED}❌ Unsupported database type: $db_type${NC}"
            echo -e "${YELLOW}💡 Please ensure your database is properly configured${NC}"
            exit 1
            ;;
    esac
    
    echo ""
    echo -e "${BLUE}💡 Tip: You can customize the admin credentials using environment variables:${NC}"
    echo "   export ACTIVEPIECES_ADMIN_EMAIL=your-email@example.com"
    echo "   export ACTIVEPIECES_ADMIN_PASSWORD=your-secure-password"
    echo "   export ACTIVEPIECES_ADMIN_FIRST_NAME=Your"
    echo "   export ACTIVEPIECES_ADMIN_LAST_NAME=Name"
}

# Run the script
main "$@"

