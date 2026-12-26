import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Module = require('node:module');
const originalLoad = Module._load;
let asAppCalls = 0;
let response = { ok: false, status: 403 };
Module._load = function(request, parent, isMain) {
  if (request === '@forge/api') return {
    route: (strings, ...values) => strings.reduce((out, part, i) => out + (values[i - 1] ?? '') + part),
    asUser: () => ({ requestJira: async () => response, requestConfluence: async () => response }),
    asApp: () => { asAppCalls++; throw new Error('unexpected app escalation'); },
  };
  return originalLoad.call(this, request, parent, isMain);
};
const client = require('../src/services/atlassianClient');
Module._load = originalLoad;

test('denied user reads do not retry with app identity or become sample data', async () => {
  asAppCalls = 0;
  response = { ok: false, status: 403 };
  await assert.rejects(client.fetchWorkspaceContext({ useSampleFallback: true }), /403/);
  assert.equal(asAppCalls, 0);
});
