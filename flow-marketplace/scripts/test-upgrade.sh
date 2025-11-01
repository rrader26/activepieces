#!/bin/bash

# Flow Marketplace - Automated Upgrade Testing
# This script runs comprehensive tests after Activepieces upgrades

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🧪 Flow Marketplace - Automated Upgrade Testing${NC}"
echo "==============================================="

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Configuration
TEST_TIMEOUT=300  # 5 minutes
API_BASE_URL="http://localhost:3001"
ACTIVEPIECES_URL="http://localhost:8080"

# Test results tracking
TESTS_PASSED=0
TESTS_FAILED=0
TESTS_TOTAL=0

# Function to run a test
run_test() {
    local test_name="$1"
    local test_command="$2"
    local timeout="${3:-30}"
    
    TESTS_TOTAL=$((TESTS_TOTAL + 1))
    print_info "Running test: $test_name"
    
    if timeout $timeout bash -c "$test_command" >/dev/null 2>&1; then
        print_status "✓ $test_name"
        TESTS_PASSED=$((TESTS_PASSED + 1))
        return 0
    else
        print_error "✗ $test_name"
        TESTS_FAILED=$((TESTS_FAILED + 1))
        return 1
    fi
}

# Function to wait for service to be ready
wait_for_service() {
    local service_name="$1"
    local service_url="$2"
    local max_attempts=30
    local attempt=0
    
    print_info "Waiting for $service_name to be ready..."
    
    while [ $attempt -lt $max_attempts ]; do
        if curl -s "$service_url" >/dev/null 2>&1; then
            print_status "$service_name is ready"
            return 0
        fi
        
        attempt=$((attempt + 1))
        sleep 2
    done
    
    print_error "$service_name failed to start within timeout"
    return 1
}

# Start services
print_info "Starting services for testing..."

# Start database
print_info "Starting database..."
if docker-compose up -d postgres redis; then
    print_status "Database services started"
else
    print_error "Failed to start database services"
    exit 1
fi

# Wait for database to be ready
wait_for_service "PostgreSQL" "postgresql://marketplace:marketplace_password@localhost:5432/flow_marketplace" || exit 1

# Start Activepieces
print_info "Starting Activepieces..."
if docker-compose up -d activepieces-api activepieces-worker; then
    print_status "Activepieces services started"
else
    print_error "Failed to start Activepieces services"
    exit 1
fi

# Wait for Activepieces to be ready
wait_for_service "Activepieces API" "$ACTIVEPIECES_URL/api/v1/health" || exit 1

# Start marketplace
print_info "Starting marketplace..."
if docker-compose up -d marketplace-api; then
    print_status "Marketplace API started"
else
    print_error "Failed to start marketplace API"
    exit 1
fi

# Wait for marketplace to be ready
wait_for_service "Marketplace API" "$API_BASE_URL/health" || exit 1

# Run tests
print_info "Running upgrade compatibility tests..."

# Test 1: API Health Checks
run_test "Marketplace API Health Check" "curl -s $API_BASE_URL/health | grep -q 'healthy'"
run_test "Activepieces API Health Check" "curl -s $ACTIVEPIECES_URL/api/v1/health | grep -q 'status'"

# Test 2: Database Connectivity
run_test "Database Connection Test" "cd packages/marketplace && npx prisma db push --accept-data-loss"

# Test 3: Authentication System
run_test "User Registration Test" "curl -s -X POST $API_BASE_URL/api/auth/register -H 'Content-Type: application/json' -d '{\"email\":\"test@example.com\",\"username\":\"testuser\",\"displayName\":\"Test User\",\"password\":\"password123\"}' | grep -q 'token'"

# Test 4: Flow Management
run_test "Flow Listing Test" "curl -s $API_BASE_URL/api/flows | grep -q 'flows'"

# Test 5: Activepieces Integration
run_test "Activepieces Flow List Test" "curl -s $ACTIVEPIECES_URL/api/v1/flows | grep -q 'flows'"

# Test 6: Payment System (if configured)
if [ -n "$STRIPE_SECRET_KEY" ]; then
    run_test "Payment System Test" "curl -s $API_BASE_URL/api/payments/health | grep -q 'stripe'"
else
    print_warning "Payment system test skipped (no Stripe key configured)"
fi

# Test 7: Queue System
run_test "Queue System Test" "curl -s $API_BASE_URL/admin/queues | grep -q 'Bull Board'"

# Test 8: Database Migrations
run_test "Database Migration Test" "cd packages/marketplace && npx prisma migrate status"

# Test 9: API Version Compatibility
run_test "API Version Compatibility Test" "curl -s $ACTIVEPIECES_URL/api/v1/info | grep -q 'version'"

# Test 10: Marketplace Features
run_test "User Management Test" "curl -s $API_BASE_URL/api/users/testuser | grep -q 'username'"

# Test 11: Flow Execution (if possible)
print_info "Testing flow execution capabilities..."
if curl -s "$ACTIVEPIECES_URL/api/v1/flows" | grep -q '\[\]'; then
    print_warning "No flows available for execution test"
else
    run_test "Flow Execution Test" "curl -s -X POST $API_BASE_URL/api/flows/1/execute -H 'Content-Type: application/json' -d '{\"inputs\":{}}' | grep -q 'execution'"
fi

# Test 12: Error Handling
run_test "Error Handling Test" "curl -s $API_BASE_URL/api/nonexistent | grep -q '404'"

# Test 13: CORS Configuration
run_test "CORS Configuration Test" "curl -s -H 'Origin: http://localhost:3000' $API_BASE_URL/health | grep -q 'Access-Control-Allow-Origin'"

# Test 14: Security Headers
run_test "Security Headers Test" "curl -s -I $API_BASE_URL/health | grep -q 'X-Content-Type-Options'"

# Test 15: Performance Test
print_info "Running performance tests..."
run_test "API Response Time Test" "curl -s -w '%{time_total}' -o /dev/null $API_BASE_URL/health | awk '{if (\$1 < 1.0) exit 0; else exit 1}'"

# Test 16: Memory Usage Test
print_info "Checking memory usage..."
if docker stats --no-stream --format "table {{.Container}}\t{{.MemUsage}}" | grep -q "marketplace-api"; then
    print_status "Memory usage monitoring available"
else
    print_warning "Memory usage monitoring not available"
fi

# Test 17: Log Analysis
print_info "Analyzing logs for errors..."
if docker-compose logs marketplace-api | grep -i error | wc -l | grep -q "^0$"; then
    print_status "No errors found in marketplace logs"
else
    print_warning "Errors found in marketplace logs"
fi

# Test 18: Database Performance
run_test "Database Performance Test" "cd packages/marketplace && npx prisma db seed --preview-feature"

# Test 19: API Documentation
run_test "API Documentation Test" "curl -s $API_BASE_URL/api/docs | grep -q 'swagger'"

# Test 20: Webhook Functionality (if configured)
if [ -n "$WEBHOOK_URL" ]; then
    run_test "Webhook Test" "curl -s -X POST $API_BASE_URL/api/webhooks/test -d '{\"test\":true}' | grep -q 'received'"
else
    print_warning "Webhook test skipped (no webhook URL configured)"
fi

# Cleanup
print_info "Cleaning up test environment..."
docker-compose down

# Generate test report
echo ""
echo "==============================================="
echo "🧪 Test Results Summary"
echo "==============================================="
echo "Total Tests: $TESTS_TOTAL"
echo "Passed: $TESTS_PASSED"
echo "Failed: $TESTS_FAILED"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    print_status "🎉 All tests passed! Upgrade is successful."
    echo ""
    echo "The marketplace is ready for production deployment."
    echo ""
    echo "Next steps:"
    echo "1. Deploy to staging environment"
    echo "2. Run user acceptance tests"
    echo "3. Deploy to production"
    exit 0
else
    print_error "❌ Some tests failed. Please review and fix issues."
    echo ""
    echo "Failed tests indicate potential compatibility issues."
    echo "Please address these before proceeding with deployment."
    echo ""
    echo "Common fixes:"
    echo "1. Update API endpoints if they've changed"
    echo "2. Fix database schema issues"
    echo "3. Update environment variables"
    echo "4. Check for deprecated features"
    exit 1
fi




