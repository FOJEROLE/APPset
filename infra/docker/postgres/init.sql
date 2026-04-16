-- Extensions requises par Faro School
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";

-- Créer une base dédiée à chaque service principal (simule le multi-schéma prod)
-- En prod, on utilisera des schémas séparés dans la même DB tenant.
