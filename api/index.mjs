import { createApp } from '../apps/api/dist/app.factory.js';

let handlerPromise = null;

function getHandler() {
  if (handlerPromise) return handlerPromise;
  const pending = createApp().then(async (app) => {
    await app.init();
    return app.getHttpAdapter().getInstance();
  });
  handlerPromise = pending;
  return pending;
}

export default async function handler(req, res) {
  const expressApp = await getHandler();
  expressApp(req, res);
}
