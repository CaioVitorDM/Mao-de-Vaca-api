export const createAuthFlows = {
  id: '004-create-auth-flows',
  coveredBy: ['002-auth'],
  sql: `
    CREATE TABLE auth_flows (
      state_hash text PRIMARY KEY,
      binding_hash text NOT NULL,
      provider text NOT NULL,
      nonce text NOT NULL,
      verifier text NOT NULL,
      expires_at timestamptz NOT NULL
    );
    CREATE INDEX auth_flows_expiry ON auth_flows(expires_at);
  `,
}
