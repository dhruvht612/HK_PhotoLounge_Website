// Self-check for the pure helpers: node src/admin/lib/check.mjs (Node 22.18 or newer)
import assert from 'node:assert/strict';
import { addDays, fmtMoney, to12, to24 } from './format.ts';
import { toCsv } from './csv.ts';

for (const [t12, t24] of [['12:00 AM', '00:00'], ['12:30 PM', '12:30'], ['09:05 AM', '09:05'], ['11:59 PM', '23:59']]) {
  assert.equal(to24(t12), t24);
  assert.equal(to12(t24), t12);
}
assert.equal(addDays('2026-12-31', 1), '2027-01-01');
assert.equal(addDays('2028-03-01', -1), '2028-02-29');
assert.equal(fmtMoney(1051), '$1,051');
assert.equal(fmtMoney(25.5), '$25.50');
assert.equal(toCsv([['a"b', 5], ['=SUM(A1)', -5]]), '"a""b","5"\r\n"\'=SUM(A1)","-5"');
console.log('admin helpers ok');
