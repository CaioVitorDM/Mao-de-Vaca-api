export const createFinancePayments = {
  id: '008-create-finance-payments',
  coveredBy: ['001-initial'],
  sql: `
    CREATE TABLE finance_paid (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      payment_key text NOT NULL,
      PRIMARY KEY (user_id, payment_key)
    );
  `,
}
