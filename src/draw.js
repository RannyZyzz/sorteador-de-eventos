/** Sorteio criptograficamente seguro com crypto.getRandomValues. */

export function randomIndex(length, cryptoObj = globalThis.crypto) {
  const size = Number(length);
  if (!Number.isInteger(size) || size <= 0) {
    throw new Error('Não há participantes elegíveis para este sorteio.');
  }
  if (!cryptoObj?.getRandomValues) {
    throw new Error('Este navegador não oferece crypto.getRandomValues.');
  }
  const max = 0x100000000;
  const limit = Math.floor(max / size) * size;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    cryptoObj.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % size;
}

export function pickWinner(participants, blockedKeys, uniqueDraw, cryptoObj = globalThis.crypto) {
  const blocked = blockedKeys instanceof Set ? blockedKeys : new Set((blockedKeys || []).map(String));
  const eligible = uniqueDraw
    ? participants.filter((person) => !blocked.has(String(person.key)))
    : [...participants];
  if (!eligible.length) {
    throw new Error('Não há participantes elegíveis para este sorteio.');
  }
  return eligible[randomIndex(eligible.length, cryptoObj)];
}
