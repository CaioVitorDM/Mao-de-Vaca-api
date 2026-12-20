export const createUsers = {
  id: '001-create-users',
  coveredBy: ['001-initial'],
  sql: `
    CREATE TABLE users (
      id text PRIMARY KEY,
      email text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `,
}
