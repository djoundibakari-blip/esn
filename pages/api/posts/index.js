import { query, initDb } from '../../../lib/db';
import { authenticate } from '../../../lib/auth';
import { withErrorHandler } from '../../../lib/handler';
import { parseMultipart, bufferToBase64 } from '../../../lib/parseMultipart';

export const config = { api: { bodyParser: false } };

export default withErrorHandler(async function handler(req, res) {
  await initDb();
  const auth = authenticate(req);
  if (!auth) return res.status(401).json({ message: 'Non authentifié.' });

  if (req.method === 'GET') {
    const posts = await query(`
      SELECT p.*, u.id as uid, u.name as uname, u.avatar as uavatar,
             COUNT(DISTINCT l.id) as likes_count,
             COUNT(DISTINCT c.id) as comments_count,
             MAX(CASE WHEN l.user_id = ? THEN 1 ELSE 0 END) as liked
      FROM posts p
      LEFT JOIN users u ON p.user_id = u.id
      LEFT JOIN likes l ON l.post_id = p.id
      LEFT JOIN comments c ON c.post_id = p.id
      GROUP BY p.id, u.id
      ORDER BY p.created_at DESC
    `, [auth.userId]);

    return res.json(posts.map(p => ({
      id: Number(p.id), content: p.content,
      image_url: p.image_url || null, created_at: p.created_at,
      user: p.uid ? { id: Number(p.uid), name: p.uname, avatar: p.uavatar || null } : null,
      likes_count: Number(p.likes_count),
      comments_count: Number(p.comments_count),
      liked: Number(p.liked) === 1,
    })));
  }

  if (req.method === 'POST') {
    let content = '', imageUrl = null;
    const ct = req.headers['content-type'] || '';

    if (ct.includes('multipart')) {
      const { fields, files } = await parseMultipart(req);
      content = fields.content || '';
      if (files.image) imageUrl = bufferToBase64(files.image);
    } else {
      const body = await new Promise(r => {
        let d = '';
        req.on('data', c => d += c);
        req.on('end', () => r(JSON.parse(d || '{}')));
      });
      content = body.content || '';
    }

    if (!content.trim() && !imageUrl)
      return res.status(422).json({ message: 'Contenu requis.' });

    const rows = await query(
      'INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?) RETURNING *',
      [auth.userId, content.trim() || ' ', imageUrl]
    );
    const post = rows[0];
    const [u] = await query('SELECT id, name, avatar FROM users WHERE id = ?', [auth.userId]);

    return res.status(201).json({
      id: Number(post.id), content: post.content,
      image_url: post.image_url || null, created_at: post.created_at,
      user: { id: Number(u.id), name: u.name, avatar: u.avatar || null },
      likes_count: 0, comments_count: 0, liked: false,
    });
  }

  res.status(405).end();
});
