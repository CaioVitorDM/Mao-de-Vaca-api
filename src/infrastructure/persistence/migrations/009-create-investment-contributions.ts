export const createInvestmentContributions = {
  id: '009-create-investment-contributions',
  sql: `
    CREATE TABLE investment_contributions (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id text NOT NULL,
      asset_id text NOT NULL,
      date date NOT NULL,
      amount numeric(18,2) NOT NULL CHECK (amount > 0),
      PRIMARY KEY (user_id, id)
    );
    CREATE INDEX investment_contributions_user_date ON investment_contributions(user_id, date);
  `,
}
