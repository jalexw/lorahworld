#!/bin/bash
# Provisions the default Lorahworld application database and login role.
#
# The official postgres image executes every script in
# /docker-entrypoint-initdb.d/ exactly once, on first boot when the data
# directory is empty. It runs as the bootstrap superuser ($POSTGRES_USER)
# against the bootstrap database ($POSTGRES_DB).
#
# Configure via the APP_DB_* environment variables (see docker-compose.yml).
set -euo pipefail

APP_DB_USER="${APP_DB_USER:-lorahworld}"
APP_DB_PASSWORD="${APP_DB_PASSWORD:-lorahworld}"
APP_DB_NAME="${APP_DB_NAME:-lorahworld}"

# Create the application login role if it does not already exist.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
	DO
	\$\$
	BEGIN
	  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '${APP_DB_USER}') THEN
	    CREATE ROLE "${APP_DB_USER}" LOGIN PASSWORD '${APP_DB_PASSWORD}';
	  END IF;
	END
	\$\$;
EOSQL

# CREATE DATABASE cannot run inside a transaction/DO block, so guard with createdb.
if ! psql -tAc "SELECT 1 FROM pg_database WHERE datname = '${APP_DB_NAME}'" \
	--username "$POSTGRES_USER" --dbname "$POSTGRES_DB" | grep -q 1; then
	createdb --username "$POSTGRES_USER" --owner "$APP_DB_USER" "$APP_DB_NAME"
fi

# Make sure the application role can use its database.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
	GRANT ALL PRIVILEGES ON DATABASE "${APP_DB_NAME}" TO "${APP_DB_USER}";
EOSQL

# Grant schema-level privileges on the public schema of the new database.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$APP_DB_NAME" <<-EOSQL
	GRANT ALL ON SCHEMA public TO "${APP_DB_USER}";
EOSQL

echo "Initialized Lorahworld database '${APP_DB_NAME}' owned by role '${APP_DB_USER}'."
