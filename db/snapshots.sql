-- A saved edit is private to one editor, even inside a shared workspace.
-- Resetting this history leaves manuscripts and their revisions intact.
CREATE TABLE editorial.snapshots (
  account_id text,
  workspace_id text,
  id bigint GENERATED ALWAYS AS IDENTITY,
  character_name varchar(64) NOT NULL CHECK (btrim(character_name) <> ''),
  death_date date NOT NULL,
  pickup_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (account_id, workspace_id, id),
  FOREIGN KEY (account_id, workspace_id) REFERENCES editorial.memberships
);

ALTER TABLE editorial.snapshots ENABLE ROW LEVEL SECURITY;
GRANT SELECT, DELETE, INSERT (account_id, workspace_id, character_name, death_date, pickup_date)
  ON editorial.snapshots TO manuscript_app;

-- Memberships are themselves filtered by the transaction's app.user_id.
CREATE POLICY own_snapshots ON editorial.snapshots TO manuscript_app
  USING ((account_id, workspace_id) IN (
    SELECT account_id, workspace_id FROM editorial.memberships
  ));
