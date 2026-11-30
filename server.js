import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { neon } from '@neondatabase/serverless';

const app = express();
app.use(cors());
app.use(express.json());

const sql = neon(process.env.DATABASE_URL);

app.get('/api', async (req, res) => {
  res.json({ message: 'Mikojet API + Neon is working!' });
});

app.post('/api/signup', async (req, res) => {
  const { name, email, phone, password } = req.body;
  try {
    const hashed = await bcrypt.hash(password, 10);
    const user = await sql`
      INSERT INTO users (name, email, phone, password)
      VALUES (${name}, ${email}, ${phone}, ${hashed})
      RETURNING id, name, email, phone
    `;
    res.json(user[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const users = await sql`SELECT * FROM users WHERE email = ${email}`;
    if (users.length === 0) return res.status(400).json({ error: 'User not found' });
    const ok = await bcrypt.compare(password, users[0].password);
    if (!ok) return res.status(400).json({ error: 'Wrong password' });
    res.json({ id: users[0].id, name: users[0].name, email: users[0].email });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/orders', async (req, res) => {
  const { user_id, pickup, dropoff, price } = req.body;
  try {
    const order = await sql`
      INSERT INTO orders (user_id, pickup, dropoff, price)
      VALUES (${user_id}, ${pickup}, ${dropoff}, ${price})
      RETURNING *
    `;
    res.json(order[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default app;
