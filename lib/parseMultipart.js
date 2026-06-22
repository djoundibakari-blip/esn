import Busboy from 'busboy';

export function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const bb = Busboy({ headers: req.headers, limits: { fileSize: 4 * 1024 * 1024 } });
    const fields = {};
    const files = {};

    bb.on('field', (name, val) => { fields[name] = val; });
    bb.on('file', (name, stream, info) => {
      const chunks = [];
      stream.on('data', d => chunks.push(d));
      stream.on('end', () => {
        files[name] = {
          buffer: Buffer.concat(chunks),
          mimetype: info.mimeType || 'application/octet-stream',
        };
      });
    });
    bb.on('finish', () => resolve({ fields, files }));
    bb.on('error', reject);
    req.pipe(bb);
  });
}

export function bufferToBase64(file) {
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
}
