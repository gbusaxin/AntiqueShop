import type { Breadcrumb, Event } from '@sentry/nextjs'

/**
 * Sentry v11 collects request/response bodies, DB query parameters, stack-frame local variables,
 * cookies, headers and user info by default; on this store those hold emails, addresses and tokens.
 */
export const dataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
}

const EMAIL = /[^\s@"'\\<>(),;:]+@[^\s@"'\\<>(),;:]+\.[a-z]{2,}/gi

/**
 * Strips personal data before an event leaves the app: request bodies (checkout/contact forms),
 * cookies, auth headers, the user beyond their id, and any email address left in messages or stack values.
 */
export function scrubEvent<T extends Event>(event: T): T {
  if (event.request) {
    delete event.request.data
    delete event.request.cookies
    if (event.request.headers) {
      for (const h of Object.keys(event.request.headers)) {
        // eslint-disable-next-line security/detect-object-injection -- h is a key of this same object
        if (/^(cookie|authorization|x-forwarded-for|x-real-ip)$/i.test(h)) delete event.request.headers[h]
      }
    }
  }
  if (event.user) event.user = event.user.id ? { id: event.user.id } : undefined
  return JSON.parse(JSON.stringify(event).replace(EMAIL, '[email]')) as T
}

// console.error lines in API routes can carry Postgres "Failing row contains (...)" details with names/addresses
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  return breadcrumb.category === 'console' ? null : breadcrumb
}
