CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  full_name TEXT,
  face_enrolled BOOLEAN DEFAULT false,
  face_descriptor TEXT,
  notification_email_enabled BOOLEAN DEFAULT true,
  push_subscription TEXT
);

CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  description TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL,
  type TEXT CHECK (type IN ('income', 'expense')) NOT NULL,
  date DATE NOT NULL,
  category TEXT NOT NULL,
  notes TEXT,
  installments INTEGER DEFAULT 1,
  installment_number INTEGER DEFAULT 1,
  parent_transaction_id TEXT REFERENCES transactions(id),
  is_parent BOOLEAN DEFAULT false,
  status TEXT CHECK (status IN ('completed', 'pending', 'paid', 'parcelado')) DEFAULT 'pending',
  paid_at TIMESTAMP
);

CREATE TABLE calendar_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  dates JSON NOT NULL,
  annotation TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  amount NUMERIC(12, 2),
  description TEXT,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
