export const createPortfolioValuations = {
  id: '010-create-portfolio-valuations',
  sql: `
    CREATE TABLE portfolio_valuations (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      month text NOT NULL,
      value numeric(18,2) NOT NULL CHECK (value >= 0),
      PRIMARY KEY (user_id, month)
    );
  `,
}
