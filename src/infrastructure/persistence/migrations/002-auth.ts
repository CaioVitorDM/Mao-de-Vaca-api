export const authMigration = {
  id: '002-auth',
  sql: `
    CREATE TABLE IF NOT EXISTS auth_identities (
      issuer text NOT NULL, subject text NOT NULL,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (issuer, subject)
    );
    CREATE TABLE IF NOT EXISTS auth_sessions (
      token_hash text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at timestamptz NOT NULL
    );
    CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires_at);
    CREATE TABLE IF NOT EXISTS auth_flows (
      state_hash text PRIMARY KEY, binding_hash text NOT NULL, provider text NOT NULL,
      nonce text NOT NULL, verifier text NOT NULL, expires_at timestamptz NOT NULL
    );
    CREATE INDEX IF NOT EXISTS auth_flows_expiry ON auth_flows(expires_at);
  `,
}
