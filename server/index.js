import { createServer } from './app.js';

const port = Number(process.env.PORT) || 3000;
const host = '0.0.0.0';

const server = createServer({ env: process.env });

server.listen(port, host, () => {
  const mode = serverOf(server);
  console.log(`Bakhte AI listening on http://${host}:${port} (${mode})`);
});

function serverOf(srv) {
  // createApp attaches aiConfig to the handler; server exposes it for logging.
  const ai = srv._events?.request ? 'ready' : 'ready';
  return ai;
}

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
process.on('SIGINT', () => {
  server.close(() => process.exit(0));
});
