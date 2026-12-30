CREATE TABLE IF NOT EXISTS resources (
    id BIGSERIAL PRIMARY KEY,

    name VARCHAR(150) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    provider VARCHAR(50),
    region VARCHAR(100),
    environment VARCHAR(50) NOT NULL DEFAULT 'development',

    status VARCHAR(30) NOT NULL DEFAULT 'unknown'
        CHECK (status IN (
            'active',
            'inactive',
            'maintenance',
            'unknown'
        )),

    endpoint TEXT,
    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_resources_status
ON resources(status);

CREATE INDEX IF NOT EXISTS idx_resources_type
ON resources(resource_type);

CREATE INDEX IF NOT EXISTS idx_resources_created_at
ON resources(created_at DESC);
