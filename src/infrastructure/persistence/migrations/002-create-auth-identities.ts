export const createAuthIdentities = {
  id: '002-create-auth-identities',
  coveredBy: ['002-auth'],
  sql: `
    CREATE TABLE auth_identities (
      issuer text NOT NULL,
      subject text NOT NULL,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (issuer, subject)
    );
  `,
}
