import { createApp } from './app.factory.js';
import { APP_CONFIG, type AppConfig } from './config.js';

const app = await createApp();
const { PORT, IS_VERCEL } = app.get<AppConfig>(APP_CONFIG);

if (IS_VERCEL) {
  await app.listen(process.env.PORT ?? PORT);
} else {
  // 127.0.0.1 keeps the API off the local network. Never change it to 0.0.0.0.
  await app.listen(PORT, '127.0.0.1');
  console.log(`Temp Inbox API is running on http://localhost:${PORT}`);
}
