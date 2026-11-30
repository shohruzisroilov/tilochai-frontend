/**
 * The only file that imports the Sentry SDK, and only by name.
 *
 * sentry.ts loads this with a dynamic import. Importing the SDK module itself
 * dynamically would pull the whole package (~163 kB gzip, replay and feedback
 * included) into the chunk, because a module namespace cannot be tree-shaken; named
 * imports here keep the chunk to the two functions actually used.
 */
export { init, captureException } from '@sentry/react';
