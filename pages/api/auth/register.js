import bcrypt from 'bcryptjs';
import { query, initDb } from '../../../lib/db';
import { signToken } from '../../../lib/auth';
import { withErrorHandler } from '../../../lib/handler';

export default withErrorHandler(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  await initDb();

  const { name, email, password } = req.body || {};
  if (!name || !email || !password)
    return res.status(422).json({ message: 'Champs requis manquants.' });
  if (password.length < 8)
    return res.status(422).json({ message: 'Mot de passe trop court (8 caractères min).' });

  const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0)
    return res.status(409).json({ message: 'Email déjà utilisé.' });

  const hash = await bcrypt.hash(password, 12);
  const rows = await query(
    'INSERT INTO users (name, email, password) VALUES (?, ?, ?) RETURNING id, name, email, avatar, created_at',
    [name, email, hash]
  );

  const user = rows[0];
  const token = signToken({ userId: Number(user.id), email });
  return res.status(201).json({ token, user });
});
