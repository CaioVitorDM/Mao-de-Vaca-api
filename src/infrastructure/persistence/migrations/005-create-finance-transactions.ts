export const createFinanceTransactions = {
  id: '005-create-finance-transactions',
  coveredBy: ['001-initial'],
  sql: `
    CREATE TABLE finance_transactions (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id text NOT NULL,
      name text NOT NULL,
      date date NOT NULL,
      value numeric(18,2) NOT NULL CHECK (value > 0),
      kind text NOT NULL CHECK (kind IN ('Despesa', 'Receita')),
      category text NOT NULL,
      rule_id text,
      payment_key text,
      position integer NOT NULL,
      PRIMARY KEY (user_id, id)
    );
    CREATE INDEX finance_transactions_user_date ON finance_transactions(user_id, date);
  `,
}
