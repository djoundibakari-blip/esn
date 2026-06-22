import { query } from '../../../../../lib/db';
import { authenticate } from '../../../../../lib/auth';
import { withErrorHandler } from '../../../../../lib/handler';

export default withErrorHandler(async function handler(req, res) {
  const auth = authenticate(req);
  if (!auth) return res.status(401).json({ message: 'Non authentifié.' });

  const postId = req.query.id;

  if (req.method === 'GET') {
    const comments = await query(`
      SELECT c.*, u.id as uid, u.name as uname, u.avatar as uavatar
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
    `, [postId]);

    return res.json(comments.map(c => ({
      id: Number(c.id), content: c.content, created_at: c.created_at,
      user: c.uid ? { id: Number(c.uid), name: c.uname, avatar: c.uavatar || null } : null,
    })));
  }

  if (req.method === 'POST') {
    const { content } = req.body || {};
    if (!content?.trim())
      return res.status(422).json({ message: 'Contenu requis.' });

    const rows = await query(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?) RETURNING *',
      [postId, auth.userId, content.trim()]
    );
    const [u] = await query('SELECT id, name, avatar FROM users WHERE id = ?', [auth.userId]);
    const c = rows[0];
    return res.status(201).json({
      id: Number(c.id), content: c.content, created_at: c.created_at,
      user: { id: Number(u.id), name: u.name, avatar: u.avatar || null },
    });
  }

  res.status(405).end();
});
