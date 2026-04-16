-- Extensions requises par Faro School
-- NOTE: ce script ne s'exécute QU'UNE FOIS sur un volume vide.
-- Pour le re-jouer, il faut faire `docker compose down -v` (détruit les données).
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";

-- Modèle de persistence Faro School (voir spec sections 3.2 et 7.6) :
-- - Une base PostgreSQL par cellule (pas par tenant)
-- - Un schéma par service (identity, tenancy, grades, ...) dans cette base
-- - Isolation multi-tenant via Row Level Security (RLS) sur les tables,
--   pilotée par le setting de session `app.tenant_id`
-- Les schémas par service seront créés par les migrations de chaque service
-- (pas dans ce init.sql — chaque service possède ses propres migrations).
