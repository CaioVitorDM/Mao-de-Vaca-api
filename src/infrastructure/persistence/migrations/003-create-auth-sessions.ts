export const createAuthSessions = {
  id: '003-create-auth-sessions',
  coveredBy: ['002-auth'],
  sql: `
    CREATE TABLE auth_sessions (
      token_hash text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at timestamptz NOT NULL
    );
    CREATE INDEX auth_sessions_expiry ON auth_sessions(expires_at);
  `,
}
