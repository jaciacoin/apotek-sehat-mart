-- D1 schema top-up DOKU (v5.8.0)
CREATE TABLE IF NOT EXISTS orders (
  invoice TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  email TEXT,
  package_id TEXT NOT NULL,
  diamonds INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL,            -- PENDING | PAID | FAILED | EXPIRED
  payment_url TEXT,
  channel TEXT,
  note TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  paid_at INTEGER,
  checked_at INTEGER,
  claimed_at INTEGER,
  claim_nonce TEXT
);
CREATE INDEX IF NOT EXISTS orders_uid ON orders (uid, created_at);
CREATE TABLE IF NOT EXISTS notifications (
  request_id TEXT PRIMARY KEY,
  invoice TEXT,
  status TEXT,
  received_at INTEGER
);
