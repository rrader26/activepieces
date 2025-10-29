# Activepieces Admin Setup

This directory contains tools to ensure a default admin account exists in your Activepieces installation.

## Quick Start

### Option 1: Automated Setup (Recommended)

```bash
# Run the comprehensive setup script
./tools/setup-admin.sh
```

This script will:
- Detect your database type (SQLite/PostgreSQL)
- Create an admin user if none exists
- Work with both running and stopped servers
- Provide clear instructions for next steps

### Option 2: API-based Setup

```bash
# Start the server first
npm start

# In another terminal, run the API setup
node tools/ensure-admin.js
```

### Option 3: Database Setup

```bash
# Direct database manipulation (use when server is stopped)
node tools/ensure-admin-db.js
```

## Configuration

You can customize the default admin credentials using environment variables:

```bash
export ACTIVEPIECES_ADMIN_EMAIL=admin@yourcompany.com
export ACTIVEPIECES_ADMIN_PASSWORD=your-secure-password
export ACTIVEPIECES_ADMIN_FIRST_NAME=Your
export ACTIVEPIECES_ADMIN_LAST_NAME=Name
```

## Default Credentials

If no environment variables are set, the following defaults are used:

- **Email**: `admin@activepieces.com`
- **Password**: `admin123456`
- **Name**: `Admin User`

## How It Works

### Automatic Admin Creation

The system automatically creates a platform admin when:

1. **First User Signup**: The first user to sign up becomes the platform owner with admin privileges
2. **Database Seeds**: The `admin-seed.ts` runs during database initialization to ensure an admin exists
3. **Development Mode**: In development, a default admin user is created automatically

### Manual Admin Creation

If you need to create an admin user manually:

1. **Via Web Interface**: 
   - Sign up as the first user (becomes admin automatically)
   - Or have an existing admin promote another user to admin

2. **Via Database**:
   - Use the provided scripts to create admin users directly in the database
   - Update the `platformRole` field to `'ADMIN'` in the `user` table

3. **Via API**:
   - Use the signup endpoint with proper authentication
   - The first user automatically becomes admin

## Troubleshooting

### Server Not Running
If the server isn't running, the API-based approach won't work. Use the database approach instead:

```bash
node tools/ensure-admin-db.js
```

### Database Connection Issues
Ensure your database is properly configured in `packages/server/api/.env`:

```env
# For SQLite (default)
DB_TYPE=sqlite
DB_SQLITE_FILE_PATH=packages/server/api/database.sqlite

# For PostgreSQL
DB_TYPE=postgres
DB_POSTGRES_HOST=localhost
DB_POSTGRES_PORT=5432
DB_POSTGRES_USERNAME=activepieces
DB_POSTGRES_PASSWORD=password
DB_POSTGRES_DATABASE=activepieces
```

### Admin Already Exists
If an admin user already exists, the scripts will detect this and skip creation. You can:

1. Use the existing admin credentials
2. Reset the database and run the setup again
3. Manually update user roles in the database

## Security Notes

- **Change Default Passwords**: Always change the default admin password in production
- **Secure Environment Variables**: Store admin credentials securely, not in plain text
- **Database Access**: Ensure database access is properly secured
- **Network Security**: Use HTTPS in production environments

## Production Considerations

In production environments:

1. **Set Strong Passwords**: Use complex, unique passwords for admin accounts
2. **Limit Admin Access**: Only create admin accounts for trusted users
3. **Monitor Access**: Keep track of who has admin privileges
4. **Regular Audits**: Periodically review admin user accounts

## Support

If you encounter issues:

1. Check the server logs for error messages
2. Verify database connectivity
3. Ensure all required environment variables are set
4. Check that the database schema is up to date (run migrations)

For more help, refer to the main Activepieces documentation or create an issue in the repository.

