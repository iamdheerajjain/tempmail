import { lazy } from 'react';

const loadMessageView = () =>
  import('./inbox/MessageView').then((module) => ({ default: module.MessageView }));

/** Becomes its own file in the build, together with everything only it uses, such as EmailFrame. */
export const MessageView = lazy(loadMessageView);

export const ConnectScreen = lazy(() =>
  import('./connection/ConnectScreen').then((module) => ({ default: module.ConnectScreen })),
);

/** Call this when the pointer or the keyboard focus reaches an email, so opening it has no delay. */
export function preloadMessageView(): void {
  // If this fails, opening the email tries again and shows the problem.
  loadMessageView().catch(() => undefined);
}
