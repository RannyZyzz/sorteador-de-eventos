/** BR Code Pix (EMV) com CRC16-CCITT e valor livre (sem o campo 54). */

export const PIX_KEY = '1f19360f-b759-45f4-b6b6-bead3507327c';
export const PIX_NAME = 'RANNIER REIS';
export const PIX_CITY = 'BRASIL';
export const PIX_TXID = '***';

export function tlv(id, value) {
  const text = String(value);
  if (text.length > 99) throw new Error(`Campo ${id} excede 99 caracteres.`);
  return `${id}${String(text.length).padStart(2, '0')}${text}`;
}

export function crc16Ccitt(payload) {
  let crc = 0xffff;
  const bytes = typeof payload === 'string' ? new TextEncoder().encode(payload) : payload;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildPixPayload({
  key = PIX_KEY,
  name = PIX_NAME,
  city = PIX_CITY,
  txid = PIX_TXID
} = {}) {
  const merchant = tlv('00', 'br.gov.bcb.pix') + tlv('01', key);
  const additional = tlv('05', txid);
  const body = [
    tlv('00', '01'),
    tlv('26', merchant),
    tlv('52', '0000'),
    tlv('53', '986'),
    tlv('58', 'BR'),
    tlv('59', name.slice(0, 25)),
    tlv('60', city.slice(0, 15)),
    tlv('62', additional)
  ].join('');
  const withCrcId = `${body}6304`;
  return `${withCrcId}${crc16Ccitt(withCrcId)}`;
}

export function payloadHasAmount(payload) {
  return /(?:^|[^0-9])54\d{2}/.test(String(payload || ''));
}
