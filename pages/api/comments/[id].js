import { query } from '../../../lib/db';
import { authenticate } from '../../../lib/auth';
import { withErrorHandler } from '../../../lib/handler';

export default withErrorHandler(async function handler(req, res) {
  const auth = authenticate(req);
  if (!auth) return res.status(401).json({ message: 'Non authentifié.' });

  const commentId = req.query.id;
  const [comment] = await query('SELECT * FROM comments WHERE id = ?', [commentId]);
  if (!comment) return res.status(404).json({ message: 'Commentaire introuvable.' });
  if (Number(comment.user_id) !== auth.userId)
    return res.status(403).json({ message: 'Accès refusé.' });

  if (req.method === 'PUT') {
    const { content } = req.body || {};
    if (!content?.trim())
      return res.status(422).json({ message: 'Contenu requis.' });
    const rows = await query(
      'UPDATE comments SET content = ? WHERE id = ? RETURNING *',
      [content.trim(), commentId]
    );
    return res.json(rows[0]);
  }

  if (req.method === 'DELETE') {
    await query('DELETE FROM comments WHERE id = ?', [commentId]);
    return res.status(204).end();
  }

  res.status(405).end();
});
