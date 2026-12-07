\getenv app_username DB_USERNAME
\getenv app_password DB_PASSWORD
\getenv app_database POSTGRES_DB

CREATE ROLE :"app_username" LOGIN PASSWORD :'app_password';
GRANT CONNECT ON DATABASE :"app_database" TO :"app_username";
GRANT USAGE, CREATE ON SCHEMA public TO :"app_username";
