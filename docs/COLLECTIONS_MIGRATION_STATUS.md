# Collections Migration Status

## ✅ Migration Created and Registered

The migration to add `platformId` to collections has been created and registered in both PostgreSQL and SQLite connection files.

### Migration File
- **Location**: `packages/server/api/src/app/database/migration/common/1765000000000-AddPlatformIdToCollections.ts`
- **Name**: `AddPlatformIdToCollections1765000000000`

### What the Migration Does

#### PostgreSQL:
1. Adds `platformId` column (character varying(21)) with default empty string
2. Drops old unique index on `name` only
3. Creates new unique index on `(platformId, name)` - allows same collection name across platforms
4. Creates index on `platformId` for filtering
5. Removes default value after migration (for future inserts)

#### SQLite:
1. Creates new table with `platformId` column
2. Copies existing data (with empty string as default platformId)
3. Drops old table and renames new table
4. Creates new indices

### Migration Registration

✅ **PostgreSQL**: Registered in `packages/server/api/src/app/database/postgres-connection.ts`
✅ **SQLite**: Registered in `packages/server/api/src/app/database/sqlite-connection.ts`

### When Migration Runs

The migration will run automatically when:
- The application starts
- `runMigrations: true` is set (default in production)
- Database connection is initialized

### Important Notes

1. **Existing Collections**: Collections created before this migration will have `platformId = ''` (empty string). These will need to be manually updated or migrated to a specific platform.

2. **Data Migration**: If you have existing collections, you may want to:
   - Update existing collections to assign them to the correct platform
   - Or delete and recreate them with the new platform-scoped system

3. **Backward Compatibility**: The migration handles existing data by:
   - Setting default platformId to empty string for existing records
   - Maintaining data integrity during the migration

### Running the Migration

The migration will run automatically on next application startup. To verify:

1. **Check migration status**:
   ```bash
   # The migration should appear in the migrations table
   # TypeORM tracks which migrations have run
   ```

2. **Verify the schema**:
   ```sql
   -- PostgreSQL
   \d collection_definition
   
   -- Should show platformId column and new indices
   ```

3. **Test collections**:
   - Create a new collection (should have platformId automatically)
   - Verify collections are scoped to the platform

### Rollback

If needed, the migration includes a `down()` method that:
- Removes the `platformId` column
- Restores the old unique index on `name`
- **WARNING**: This will lose platform scoping data

### Next Steps

1. ✅ Migration file created
2. ✅ Migration registered in both database connections
3. ✅ Entity updated to include platformId
4. ✅ CollectionManager updated to use platformId
5. ✅ API endpoints updated to filter by platformId
6. ⏳ **Migration will run automatically on next app restart**

### Testing the Migration

After the migration runs, verify:

1. **Database Schema**:
   ```sql
   -- Check column exists
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_name = 'collection_definition' AND column_name = 'platformId';
   
   -- Check indices
   SELECT indexname, indexdef 
   FROM pg_indexes 
   WHERE tablename = 'collection_definition';
   ```

2. **Create a Collection**:
   - Should automatically get platformId from request
   - Should be scoped to the requesting platform

3. **List Collections**:
   - Should only show collections for the current platform
   - Collections from other platforms should be hidden

---

## 🎉 Migration Ready!

The migration is ready to run. It will execute automatically the next time you start the application. All new collections will be automatically assigned to the correct platform.

