-- Install as the migration owner. Only a trusted backend may assume this role
-- and set app.user_id from a verified identity, locally to one transaction.
-- Roles are shared by all databases in the cluster.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'manuscript_app') THEN
    CREATE ROLE manuscript_app NOLOGIN NOBYPASSRLS;
  ELSIF EXISTS (
    SELECT FROM pg_roles
    WHERE rolname = 'manuscript_app' AND (rolsuper OR rolbypassrls OR rolcanlogin)
  ) THEN
    RAISE EXCEPTION 'Expected an unprivileged manuscript_app role';
  END IF;
END
$$;
CREATE SCHEMA editorial;
GRANT USAGE ON SCHEMA editorial TO manuscript_app;

CREATE TABLE editorial.accounts (
  id text PRIMARY KEY CHECK (id <> '')
);

CREATE TABLE editorial.workspaces (
  id text PRIMARY KEY
);

-- Membership changes are reserved for the provisioning service.
CREATE TABLE editorial.memberships (
  account_id text REFERENCES editorial.accounts,
  workspace_id text REFERENCES editorial.workspaces,
  PRIMARY KEY (account_id, workspace_id)
);

CREATE TABLE editorial.books (
  workspace_id text REFERENCES editorial.workspaces,
  book_id text,
  title text NOT NULL,
  PRIMARY KEY (workspace_id, book_id)
);

CREATE TABLE editorial.revisions (
  workspace_id text,
  book_id text,
  revision integer CHECK (revision > 0),
  manuscript text NOT NULL,
  PRIMARY KEY (workspace_id, book_id, revision),
  FOREIGN KEY (workspace_id, book_id) REFERENCES editorial.books
);

-- A warning can quote both books. Each source must belong to this workspace.
CREATE TABLE editorial.findings (
  workspace_id text,
  finding_id text,
  first_book text NOT NULL,
  first_revision integer NOT NULL,
  second_book text NOT NULL,
  second_revision integer NOT NULL,
  detail text NOT NULL,
  PRIMARY KEY (workspace_id, finding_id),
  FOREIGN KEY (workspace_id, first_book, first_revision) REFERENCES editorial.revisions,
  FOREIGN KEY (workspace_id, second_book, second_revision) REFERENCES editorial.revisions
);

ALTER TABLE editorial.memberships ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON editorial.memberships TO manuscript_app;
CREATE POLICY own_memberships ON editorial.memberships FOR SELECT TO manuscript_app
  USING (account_id = NULLIF(current_setting('app.user_id', true), ''));

-- The membership subquery runs as the caller, so it only sees their own rows.
-- New revisions are appended. The app cannot rewrite historical evidence.
GRANT SELECT, INSERT ON editorial.books, editorial.revisions, editorial.findings
  TO manuscript_app;

ALTER TABLE editorial.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE editorial.revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE editorial.findings ENABLE ROW LEVEL SECURITY;

-- PostgreSQL uses USING for WITH CHECK as well when the latter is omitted.
CREATE POLICY member_books ON editorial.books TO manuscript_app
  USING (workspace_id IN (SELECT workspace_id FROM editorial.memberships));
CREATE POLICY member_revisions ON editorial.revisions TO manuscript_app
  USING (workspace_id IN (SELECT workspace_id FROM editorial.memberships));
CREATE POLICY member_findings ON editorial.findings TO manuscript_app
  USING (workspace_id IN (SELECT workspace_id FROM editorial.memberships));
