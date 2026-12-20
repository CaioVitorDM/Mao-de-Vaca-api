export const initialMigration = {
  id: '001-initial',
  sql: `
    CREATE TABLE users (
      id text PRIMARY KEY,
      email text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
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
    CREATE TABLE finance_paid (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      payment_key text NOT NULL,
      PRIMARY KEY (user_id, payment_key)
    );
  `,
}
