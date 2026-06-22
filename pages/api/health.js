export default function handler(req, res) {
  const hasDb = !!(process.env.POSTGRES_URL || process.env.DATABASE_URL);
  res.status(200).json({
    ok: true,
    db: hasDb ? 'POSTGRES_URL ok' : 'POSTGRES_URL manquant — configurez Vercel Postgres',
    ts: new Date().toISOString(),
  });
}
