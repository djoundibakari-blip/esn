import bcrypt from 'bcryptjs';
import { query } from '../../../../lib/db';
import { authenticate } from '../../../../lib/auth';
import { withErrorHandler } from '../../../../lib/handler';

export default withErrorHandler(async function handler(req, res) {
  if (req.method !== 'PUT') return res.status(405).end();
  const auth = authenticate(req);
  if (!auth) return res.status(401).json({ message: 'Non authentifié.' });
  if (Number(req.query.id) !== auth.userId)
    return res.status(403).json({ message: 'Accès refusé.' });

  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword)
    return res.status(422).json({ message: 'Champs requis manquants.' });
  if (newPassword.length < 8)
    return res.status(422).json({ message: 'Nouveau mot de passe trop court.' });

  const [user] = await query('SELECT * FROM users WHERE id = ?', [auth.userId]);
  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid)
    return res.status(401).json({ message: 'Mot de passe actuel incorrect.' });

  const hash = await bcrypt.hash(newPassword, 12);
  await query('UPDATE users SET password = ? WHERE id = ?', [hash, auth.userId]);
  return res.json({ message: 'Mot de passe mis à jour.' });
});
