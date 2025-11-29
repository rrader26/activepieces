-- Add userId column to custom_flow_template table
-- This migration adds the userId column to track template creators

-- Check if column already exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'custom_flow_template' 
        AND column_name = 'userId'
    ) THEN
        -- Add userId column
        ALTER TABLE "custom_flow_template" 
        ADD COLUMN "userId" character varying(21);
        
        -- Create index for userId
        CREATE INDEX "idx_custom_flow_template_user_id" ON "custom_flow_template" ("userId");
        
        -- Add foreign key constraint
        ALTER TABLE "custom_flow_template"
        ADD CONSTRAINT "fk_custom_flow_template_user_id" 
        FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
        
        RAISE NOTICE 'userId column added successfully';
    ELSE
        RAISE NOTICE 'userId column already exists';
    END IF;
END $$;

