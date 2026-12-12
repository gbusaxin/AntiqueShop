// Run: npx tsc src/lib/rateLimit.ts src/lib/rateLimit.test.ts --outDir /tmp/rl --module commonjs --target es2022 --types node --esModuleInterop --skipLibCheck && NODE_PATH=node_modules node --test /tmp/rl
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rateLimit } from './rateLimit'

test('cost counts one call as several requests (in-memory limiter)', async () => {
  delete process.env.UPSTASH_REDIS_REST_URL
  const key = `checkout:pieces:test-${Date.now()}`
  assert.equal((await rateLimit(key, 30, 60_000, 10)).allowed, true)
  assert.equal((await rateLimit(key, 30, 60_000, 10)).allowed, true)
  assert.equal((await rateLimit(key, 30, 60_000, 10)).allowed, true)
  assert.equal((await rateLimit(key, 30, 60_000, 1)).allowed, false, 'the 31st piece is refused')
  assert.equal((await rateLimit(`${key}-big`, 30, 60_000, 31)).allowed, false, 'one call above the cap is refused')
  assert.equal((await rateLimit(`${key}-plain`, 2, 60_000)).allowed, true, 'cost defaults to one')
})
