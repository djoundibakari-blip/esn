import { query } from '../../../../lib/db';
import { authenticate } from '../../../../lib/auth';
import { withErrorHandler } from '../../../../lib/handler';
import { parseMultipart, bufferToBase64 } from '../../../../lib/parseMultipart';

export const config = { api: { bodyParser: false } };

export default withErrorHandler(async function handler(req, res) {
  const auth = authenticate(req);
  if (!auth) return res.status(401).json({ message: 'Non authentifié.' });

  const postId = req.query.id;
  const [post] = await query('SELECT * FROM posts WHERE id = ?', [postId]);
  if (!post) return res.status(404).json({ message: 'Post introuvable.' });

  if (req.method === 'PUT') {
    if (Number(post.user_id) !== auth.userId)
      return res.status(403).json({ message: 'Accès refusé.' });

    let content = post.content, imageUrl = post.image_url;
    const ct = req.headers['content-type'] || '';

    if (ct.includes('multipart')) {
      const { fields, files } = await parseMultipart(req);
      content = fields.content || content;
      if (files.image) imageUrl = bufferToBase64(files.image);
    } else {
      const body = await new Promise(r => {
        let d = '';
        req.on('data', c => d += c);
        req.on('end', () => r(JSON.parse(d || '{}')));
      });
      content = body.content || content;
    }

    const rows = await query(
      'UPDATE posts SET content = ?, image_url = ? WHERE id = ? RETURNING *',
      [content, imageUrl, postId]
    );
    return res.json({ ...rows[0], id: Number(rows[0].id) });
  }

  if (req.method === 'DELETE') {
    if (Number(post.user_id) !== auth.userId)
      return res.status(403).json({ message: 'Accès refusé.' });
    await query('DELETE FROM posts WHERE id = ?', [postId]);
    return res.status(204).end();
  }

  res.status(405).end();
});
