import cors from 'cors';
import cron from 'node-cron';
import express from 'express';
import fs from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(__dirname, 'financeflow-data.json');
const JWT_SECRET = process.env.JWT_SECRET || 'financeflow-dev-secret';
const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

const seedUser = {
  id: 'user-demo',
  email: 'demo@financeflow.app',
  password: 'demo',
  full_name: 'Usuário Demo',
  face_enrolled: true,
  face_descriptor: JSON.stringify(new Array(128).fill(0.12)),
  notification_email_enabled: true,
  push_subscription: null
};

let db = {
  users: [seedUser],
  transactions: [
    { id: 'tx-1', user_id: seedUser.id, description: 'Salário', amount: 5200, type: 'income', date: '2026-06-01', category: 'Salário', notes: '', installments: 1, installment_number: 1, status: 'completed', is_parent: false },
    { id: 'tx-2', user_id: seedUser.id, description: 'Aluguel', amount: 1500, type: 'expense', date: '2026-06-05', category: 'Moradia', notes: '', installments: 1, installment_number: 1, status: 'pending', is_parent: false }
  ],
  calendarNotes: [],
  notifications: []
};

async function loadData() {
  try {
    db = JSON.parse(await fs.readFile(dataFile, 'utf8'));
  } catch {
    await saveData();
  }
}

async function saveData() {
  await fs.writeFile(dataFile, JSON.stringify(db, null, 2));
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  return { id: user.id, email: user.email, name: user.full_name };
}

function authenticateToken(req, res, next) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  if (!token) return res.status(401).json({ error: 'Token ausente' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.users.find((item) => item.id === payload.id);
    if (!user) return res.status(401).json({ error: 'Usuário não encontrado' });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Token inválido' });
  }
}

function calculateFaceSimilarity(descriptor1, descriptor2) {
  let distance = 0;
  const length = Math.min(descriptor1.length, descriptor2.length);
  for (let i = 0; i < length; i += 1) {
    const diff = descriptor1[i] - descriptor2[i];
    distance += diff * diff;
  }
  distance = Math.sqrt(distance);
  const similarity = 1 - distance / 100;
  return Math.max(0, Math.min(1, similarity));
}

function createInstallmentDate(startDate, offset) {
  const date = new Date(startDate);
  const desiredDay = date.getDate();
  date.setMonth(date.getMonth() + offset);
  if (date.getDate() !== desiredDay) date.setDate(0);
  return date.toISOString().split('T')[0];
}

function transactionsForMonth(userId, month, year) {
  return db.transactions.filter((transaction) => {
    const date = new Date(transaction.date);
    return transaction.user_id === userId && !transaction.is_parent && date.getMonth() === Number(month) && date.getFullYear() === Number(year);
  });
}

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.users.find((item) => item.email === email && item.password === password);
  if (!user) return res.status(401).json({ error: 'Credenciais inválidas' });
  return res.json({ token: createToken(user), user: publicUser(user) });
});

app.get('/api/auth/verify-token', authenticateToken, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.post('/api/auth/verify-face-automatic', (req, res) => {
  const { faceDescriptor } = req.body;
  const descriptorArray = new Float32Array(faceDescriptor ?? []);
  let bestMatch = null;
  let bestSimilarity = 0;

  for (const user of db.users.filter((item) => item.face_enrolled && item.face_descriptor)) {
    const storedDescriptor = new Float32Array(JSON.parse(user.face_descriptor));
    const similarity = calculateFaceSimilarity(descriptorArray, storedDescriptor);
    if (similarity > bestSimilarity) {
      bestSimilarity = similarity;
      bestMatch = user;
    }
  }

  if (bestSimilarity > 0.95 && bestMatch) {
    return res.json({ match: true, similarity: bestSimilarity, token: createToken(bestMatch), user: publicUser(bestMatch) });
  }
  return res.json({ match: false, similarity: bestSimilarity });
});

app.post('/api/auth/signup', async (req, res) => {
  const { email, password, fullName, faceDescriptor } = req.body;
  const user = {
    id: createId('user'),
    email,
    password,
    full_name: fullName,
    face_enrolled: Array.isArray(faceDescriptor),
    face_descriptor: Array.isArray(faceDescriptor) ? JSON.stringify(faceDescriptor) : null,
    notification_email_enabled: true,
    push_subscription: null
  };
  db.users.push(user);
  await saveData();
  res.json({ token: createToken(user), user: publicUser(user) });
});

app.get('/api/transactions', authenticateToken, (req, res) => {
  res.json(db.transactions.filter((transaction) => transaction.user_id === req.user.id));
});

app.post('/api/transactions', authenticateToken, async (req, res) => {
  const { description, amount, type, date, category, notes, installments = 1 } = req.body;
  const numericAmount = Number.parseFloat(amount);
  const totalInstallments = Number(installments) || 1;

  if (totalInstallments === 1) {
    const transaction = {
      id: createId('tx'),
      user_id: req.user.id,
      description,
      amount: numericAmount,
      type,
      date,
      category,
      notes,
      installments: 1,
      installment_number: 1,
      status: type === 'income' ? 'completed' : 'pending',
      is_parent: false
    };
    db.transactions.push(transaction);
    await saveData();
    return res.json({ success: true, transaction });
  }

  const installmentAmount = Number((numericAmount / totalInstallments).toFixed(2));
  const parentTransaction = {
    id: createId('tx-parent'),
    user_id: req.user.id,
    description,
    amount: numericAmount,
    type,
    date,
    category,
    notes,
    installments: totalInstallments,
    is_parent: true,
    installment_number: 0,
    status: 'parcelado'
  };
  db.transactions.push(parentTransaction);

  const childTransactions = [];
  for (let i = 0; i < totalInstallments; i += 1) {
    const childTransaction = {
      id: createId('tx-child'),
      user_id: req.user.id,
      description: `${description} (Parcela ${i + 1}/${totalInstallments})`,
      amount: installmentAmount,
      type,
      date: createInstallmentDate(date, i),
      category,
      notes,
      installments: totalInstallments,
      installment_number: i + 1,
      parent_transaction_id: parentTransaction.id,
      status: type === 'income' ? 'completed' : 'pending',
      is_parent: false
    };
    childTransactions.push(childTransaction);
    db.transactions.push(childTransaction);
  }

  await saveData();
  return res.json({ success: true, parent: parentTransaction, children: childTransactions });
});

app.get('/api/transactions/unpaid', authenticateToken, (req, res) => {
  const { month, year } = req.query;
  const unpaid = transactionsForMonth(req.user.id, month, year).filter((transaction) => transaction.type === 'expense' && transaction.status === 'pending');
  res.json(unpaid);
});

app.put('/api/transactions/:id/mark-paid', authenticateToken, async (req, res) => {
  const transaction = db.transactions.find((item) => item.id === req.params.id && item.user_id === req.user.id);
  if (!transaction) return res.status(404).json({ error: 'Transação não encontrada' });
  transaction.status = 'paid';
  transaction.paid_at = new Date().toISOString();
  await saveData();
  return res.json(transaction);
});

app.get('/api/calendar-notes', authenticateToken, (req, res) => {
  res.json(db.calendarNotes.filter((note) => note.user_id === req.user.id));
});

app.post('/api/calendar-notes', authenticateToken, async (req, res) => {
  const note = { id: createId('note'), user_id: req.user.id, dates: req.body.dates, annotation: req.body.annotation, created_at: new Date().toISOString() };
  db.calendarNotes.push(note);
  await saveData();
  res.json(note);
});

app.delete('/api/calendar-notes/:id', authenticateToken, async (req, res) => {
  db.calendarNotes = db.calendarNotes.filter((note) => !(note.id === req.params.id && note.user_id === req.user.id));
  await saveData();
  res.json({ success: true });
});

app.get('/api/notifications', authenticateToken, (req, res) => {
  res.json(db.notifications.filter((notification) => notification.user_id === req.user.id && !notification.read));
});

async function createInAppNotification(userId, message, amount, description) {
  const notification = { id: createId('notification'), user_id: userId, title: 'Despesa Não Paga', message, amount, description, read: false, created_at: new Date().toISOString() };
  db.notifications.push(notification);
  await saveData();
  return notification;
}

async function sendPushNotification(subscription, payload) {
  console.log('Push notification queued', subscription?.endpoint, payload.title);
}

async function sendEmailNotification(email, payload) {
  console.log('Email notification queued', email, payload.subject);
}

cron.schedule('0 6 6 * *', async () => {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  for (const user of db.users) {
    const unpaidExpenses = transactionsForMonth(user.id, lastMonth.getMonth(), lastMonth.getFullYear()).filter((transaction) => transaction.type === 'expense' && transaction.status === 'pending');
    for (const expense of unpaidExpenses) {
      const message = `Você não pagou: ${expense.description}`;
      await createInAppNotification(user.id, message, expense.amount, expense.description);
      if (user.push_subscription) await sendPushNotification(user.push_subscription, { title: 'Despesa Não Paga', body: message, icon: '/icons/icon.svg', badge: '/icons/badge.svg', tag: `unpaid-${expense.id}`, requireInteraction: true });
      if (user.notification_email_enabled) await sendEmailNotification(user.email, { subject: 'Você tem uma despesa não paga', message: `Você não pagou sua conta de: ${expense.description}\nValor: R$ ${expense.amount.toFixed(2)}` });
    }
  }
});

await loadData();
const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`FinanceFlow API running on ${port}`));
