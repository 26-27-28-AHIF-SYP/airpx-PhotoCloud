-- Active: 1791970604346@@127.0.0.1@5432@postgres
ALTER TABLE account
    ADD COLUMN IF NOT EXISTS role VARCHAR(16) NOT NULL DEFAULT 'USER';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'account_role_check'
          AND conrelid = 'account'::regclass
    ) THEN
        ALTER TABLE account
            ADD CONSTRAINT account_role_check CHECK (role IN ('USER', 'ADMIN'));
    END IF;
END $$;
