import { createApp } from '../apps/api/dist/app.factory.js';

type ExpressHandler = (req: unknown, res: unknown) => void;

interface NestAppLike {
  init(): Promise<unknown>;
  getHttpAdapter(): { getInstance(): unknown };
}

let handlerPromise: Promise<ExpressHandler> | null = null;

function getHandler(): Promise<ExpressHandler> {
  if (handlerPromise) return handlerPromise;
  const pending = (createApp() as Promise<NestAppLike>).then(async (app: NestAppLike) => {
    await app.init();
    return app.getHttpAdapter().getInstance() as ExpressHandler;
  });
  handlerPromise = pending;
  return pending;
}

export default async function handler(req: unknown, res: unknown): Promise<void> {
  const expressApp = await getHandler();
  expressApp(req, res);
}

