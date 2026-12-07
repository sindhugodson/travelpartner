-- Optional PostgreSQL role seed script. This file is not run automatically:
-- TripnestApplication initializes roles, and schema creation is managed by
-- the reviewed database migration process.

INSERT INTO roles(name)
SELECT 'ROLE_TRAVELER'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'ROLE_TRAVELER')
ON CONFLICT DO NOTHING;

INSERT INTO roles(name)
SELECT 'ROLE_AGENT'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'ROLE_AGENT')
ON CONFLICT DO NOTHING;

INSERT INTO roles(name)
SELECT 'ROLE_ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'ROLE_ADMIN')
ON CONFLICT DO NOTHING;
