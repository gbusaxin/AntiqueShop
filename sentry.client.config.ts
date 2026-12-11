import * as Sentry from '@sentry/nextjs'
import { dataCollection, scrubBreadcrumb, scrubEvent } from './sentry.scrub'

// No Session Replay: it records the visitor's screen and is not covered by the cookie consent.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  dataCollection,
  beforeSend: scrubEvent,
  beforeSendTransaction: scrubEvent,
  beforeBreadcrumb: scrubBreadcrumb,
  ignoreErrors: [
    'ResizeObserver loop limit exceeded',
    'ResizeObserver loop completed with undelivered notifications',
    'Non-Error promise rejection captured',
    /hydrat/i,
  ],
  environment: process.env.NODE_ENV,
})
