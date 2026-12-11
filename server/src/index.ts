import { assertServerSecrets, env } from './config/env.js';
import { createApp } from './app.js';

assertServerSecrets();

const app = createApp();
app.listen(env.port, () => {
  console.log(`Dinovo API server listening on http://localhost:${env.port}`);
});
