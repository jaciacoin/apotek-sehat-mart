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

-- v5.11: 💎 server-authoritative
CREATE TABLE IF NOT EXISTS balances (
  uid TEXT PRIMARY KEY,
  diamonds INTEGER NOT NULL DEFAULT 0 CHECK (diamonds >= 0),
  updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ledger (
  id TEXT PRIMARY KEY,             -- kunci idempoten: op:<uid>:<opId> | gs:<uid>:<op> | gc:<giftId> | tu:<invoice> | imp:<uid> | dev:<email> | ek:<uid>:<key>
  uid TEXT NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,            -- spend | earn | gift-send | gift-claim | topup | import | dev-grant
  ref TEXT,
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ledger_uid ON ledger (uid, ts);
CREATE TABLE IF NOT EXISTS gifts (
  id TEXT PRIMARY KEY,
  from_uid TEXT NOT NULL,
  to_uid TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  fee INTEGER NOT NULL,
  msg TEXT, from_name TEXT, from_apotek TEXT, from_code TEXT,
  created INTEGER NOT NULL,
  claimed_at INTEGER
);
CREATE INDEX IF NOT EXISTS gifts_to ON gifts (to_uid, claimed_at);
CREATE INDEX IF NOT EXISTS gifts_from ON gifts (from_uid, created);
