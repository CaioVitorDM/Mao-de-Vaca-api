export const createFinanceRules = {
  id: '006-create-finance-rules',
  coveredBy: ['001-initial'],
  sql: `
    CREATE TABLE finance_rules (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id text NOT NULL,
      name text NOT NULL,
      value numeric(18,2) NOT NULL CHECK (value > 0),
      kind text NOT NULL CHECK (kind IN ('Despesa', 'Receita')),
      category text NOT NULL,
      series text,
      start_date date NOT NULL,
      until_month text,
      position integer NOT NULL,
      PRIMARY KEY (user_id, id)
    );
  `,
}
