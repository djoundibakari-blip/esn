import bcrypt from 'bcryptjs';
import { query, initDb } from '../../../lib/db';
import { signToken } from '../../../lib/auth';
import { withErrorHandler } from '../../../lib/handler';

export default withErrorHandler(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  await initDb();

  const { email, password } = req.body || {};
  if (!email || !password)
    return res.status(422).json({ message: 'Email et mot de passe requis.' });

  const users = await query('SELECT * FROM users WHERE email = ?', [email]);
  if (!users.length)
    return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });

  const user = users[0];
  const valid = await bcrypt.compare(password, user.password);
  if (!valid)
    return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });

  const { password: _, ...safeUser } = user;
  const token = signToken({ userId: Number(user.id), email: user.email });
  return res.status(200).json({ token, user: safeUser });
});
