import test from 'node:test';
import assert from 'node:assert/strict';
import { PIX_CITY, PIX_KEY, PIX_NAME, buildPixPayload, crc16Ccitt, payloadHasAmount } from '../../src/pix.js';
import { pickWinner, randomIndex } from '../../src/draw.js';

test('CRC16-CCITT matches the CCITT-FALSE check value for 123456789', () => {
  assert.equal(crc16Ccitt('123456789'), '29B1');
});

test('Pix payload is free-amount, contains the random key and a valid CRC', () => {
  const payload = buildPixPayload();
  assert.equal(payload.includes(PIX_KEY), true);
  assert.equal(payload.includes(PIX_NAME), true);
  assert.equal(payload.includes(PIX_CITY), true);
  assert.equal(payload.includes('br.gov.bcb.pix'), true);
  assert.equal(payloadHasAmount(payload), false);
  assert.equal(/(?:^|[^0-9A-Za-z])54\d{2}/.test(payload), false);
  const body = payload.slice(0, -4);
  const crc = payload.slice(-4);
  assert.equal(body.endsWith('6304'), true);
  assert.equal(crc16Ccitt(body), crc);
});

test('tampering with the Pix payload invalidates the CRC', () => {
  const payload = buildPixPayload();
  const tampered = `${payload.slice(0, -4)}0000`;
  assert.notEqual(crc16Ccitt(tampered.slice(0, -4)), tampered.slice(-4));
});

test('randomIndex uses crypto.getRandomValues and stays in range', () => {
  let calls = 0;
  const fakeCrypto = {
    getRandomValues(buffer) {
      calls += 1;
      buffer[0] = 7;
      return buffer;
    }
  };
  assert.equal(randomIndex(5, fakeCrypto), 2);
  assert.equal(calls, 1);
});

test('unique draw skips blocked keys', () => {
  const people = [
    { key: 'A', name: 'Ana' },
    { key: 'B', name: 'Bruno' }
  ];
  const fakeCrypto = {
    getRandomValues(buffer) {
      buffer[0] = 0;
      return buffer;
    }
  };
  const winner = pickWinner(people, ['A'], true, fakeCrypto);
  assert.equal(winner.key, 'B');
});
