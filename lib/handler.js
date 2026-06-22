const DB_ERRORS = [
  'POSTGRES_URL', 'DATABASE_URL', 'ECONNREFUSED', 'ENOTFOUND',
  'SSL', 'password authentication', 'pg_hba', 'relation', 'does not exist',
];

export function withErrorHandler(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (err) {
      console.error('[API error]', err?.message || err);
      if (res.headersSent) return;
      const msg = err?.message || 'Erreur serveur.';
      const isDbError = DB_ERRORS.some(k => msg.includes(k));
      if (isDbError) {
        return res.status(503).json({
          message: 'Base de données non configurée. Ajoutez POSTGRES_URL dans les variables Vercel (Storage → Postgres).',
        });
      }
      res.status(500).json({ message: msg });
    }
  };
}
