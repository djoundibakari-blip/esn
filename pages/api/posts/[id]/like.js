import { query } from '../../../../lib/db';
import { authenticate } from '../../../../lib/auth';
import { withErrorHandler } from '../../../../lib/handler';

export default withErrorHandler(async function handler(req, res) {
  const auth = authenticate(req);
  if (!auth) return res.status(401).json({ message: 'Non authentifié.' });

  const postId = req.query.id;

  if (req.method === 'POST') {
    try {
      await query(
        'INSERT INTO likes (post_id, user_id) VALUES (?, ?)',
        [postId, auth.userId]
      );
    } catch {
      // Already liked — ignore duplicate
    }
  } else if (req.method === 'DELETE') {
    await query('DELETE FROM likes WHERE post_id = ? AND user_id = ?', [postId, auth.userId]);
  } else {
    return res.status(405).end();
  }

  const [{ count }] = await query('SELECT COUNT(*) as count FROM likes WHERE post_id = ?', [postId]);
  const liked = await query('SELECT id FROM likes WHERE post_id = ? AND user_id = ?', [postId, auth.userId]);
  return res.json({ likes_count: Number(count), liked: liked.length > 0 });
});
