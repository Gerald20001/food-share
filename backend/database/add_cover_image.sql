-- Add cover_image column to users table if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS cover_image TEXT;

