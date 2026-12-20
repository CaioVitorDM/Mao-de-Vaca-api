export const createFinanceAssets = {
  id: '007-create-finance-assets',
  coveredBy: ['001-initial'],
  sql: `
    CREATE TABLE finance_assets (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id text NOT NULL,
      name text NOT NULL,
      ticker text NOT NULL,
      type text NOT NULL,
      invested numeric(18,2) NOT NULL CHECK (invested > 0),
      position integer NOT NULL,
      PRIMARY KEY (user_id, id)
    );
  `,
}
