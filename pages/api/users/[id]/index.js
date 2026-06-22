import { query } from '../../../../lib/db';
import { authenticate } from '../../../../lib/auth';
import { withErrorHandler } from '../../../../lib/handler';

export default withErrorHandler(async function handler(req, res) {
  const auth = authenticate(req);
  if (!auth) return res.status(401).json({ message: 'Non authentifié.' });

  const userId = req.query.id;

  if (req.method === 'GET') {
    const [user] = await query(
      'SELECT id, name, email, avatar, created_at FROM users WHERE id = ?',
      [userId]
    );
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable.' });
    return res.json({ ...user, id: Number(user.id) });
  }

  if (req.method === 'PUT') {
    if (Number(userId) !== auth.userId)
      return res.status(403).json({ message: 'Accès refusé.' });

    const { name, email } = req.body || {};
    if (!name && !email)
      return res.status(422).json({ message: 'Aucun champ à mettre à jour.' });

    const [current] = await query('SELECT * FROM users WHERE id = ?', [userId]);
    const newName = name || current.name;
    const newEmail = email || current.email;

    if (email && email !== current.email) {
      const dup = await query('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId]);
      if (dup.length) return res.status(409).json({ message: 'Email déjà utilisé.' });
    }

    const rows = await query(
      'UPDATE users SET name = ?, email = ? WHERE id = ? RETURNING id, name, email, avatar, created_at',
      [newName, newEmail, userId]
    );
    return res.json({ ...rows[0], id: Number(rows[0].id) });
  }

  if (req.method === 'DELETE') {
    if (Number(userId) !== auth.userId)
      return res.status(403).json({ message: 'Accès refusé.' });
    await query('DELETE FROM users WHERE id = ?', [userId]);
    return res.status(204).end();
  }

  res.status(405).end();
});
