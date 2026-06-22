import { query } from '../../../../lib/db';
import { authenticate } from '../../../../lib/auth';
import { withErrorHandler } from '../../../../lib/handler';
import { parseMultipart, bufferToBase64 } from '../../../../lib/parseMultipart';

export const config = { api: { bodyParser: false } };

export default withErrorHandler(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const auth = authenticate(req);
  if (!auth) return res.status(401).json({ message: 'Non authentifié.' });
  if (Number(req.query.id) !== auth.userId)
    return res.status(403).json({ message: 'Accès refusé.' });

  const { files } = await parseMultipart(req);
  if (!files.avatar) return res.status(422).json({ message: 'Fichier requis.' });

  const base64 = bufferToBase64(files.avatar);
  const rows = await query(
    'UPDATE users SET avatar = ? WHERE id = ? RETURNING id, name, email, avatar, created_at',
    [base64, auth.userId]
  );
  return res.json({ ...rows[0], id: Number(rows[0].id) });
});
