import QRCode from 'qrcode';
import { PIX_KEY, buildPixPayload } from './pix.js';

const payload = buildPixPayload();

function ensureModal() {
  if (document.getElementById('energy-modal')) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div id="energy-modal" class="modal-backdrop hidden" hidden>
      <div class="modal energy-modal" role="dialog" aria-modal="true" aria-labelledby="energy-title" aria-describedby="energy-copy">
        <button type="button" class="modal-close" data-energy-close aria-label="Fechar">×</button>
        <div class="energy-hero">
          <span class="energy-can" aria-hidden="true">⚡</span>
          <h2 id="energy-title">Curtiu? Me paga um energético!</h2>
        </div>
        <p id="energy-copy">Se o sorteador salvou o seu evento, um Pix de valor livre já me deixa no modo turbo. Sem mensalidade, sem pegadinha: só uma lata imaginária de gratidão.</p>
        <div id="energy-qr" class="energy-qr" aria-label="QR Code Pix"></div>
        <label class="field">
          <span>Pix Copia e Cola</span>
          <textarea id="energy-payload" readonly rows="5">${payload}</textarea>
        </label>
        <div class="row">
          <button type="button" class="btn btn-primary" id="copy-payload">Copiar Pix</button>
          <button type="button" class="btn btn-secondary" id="copy-key">Copiar chave</button>
        </div>
        <p class="help">Chave aleatória: <code id="energy-key">${PIX_KEY}</code></p>
      </div>
    </div>`;
  document.body.appendChild(wrap.firstElementChild);
}

async function fillQr() {
  const box = document.getElementById('energy-qr');
  if (!box || box.dataset.ready) return;
  const svg = await QRCode.toString(payload, {
    type: 'svg',
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#1b1464', light: '#ffffff' }
  });
  box.innerHTML = svg;
  box.dataset.ready = '1';
}

function openModal() {
  ensureModal();
  const modal = document.getElementById('energy-modal');
  modal.hidden = false;
  modal.classList.remove('hidden');
  fillQr();
  modal.querySelector('[data-energy-close]')?.focus();
}

function closeModal() {
  const modal = document.getElementById('energy-modal');
  if (!modal) return;
  modal.hidden = true;
  modal.classList.add('hidden');
}

async function copyText(text, okMessage) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
  const toast = document.getElementById('toast');
  if (toast) {
    toast.textContent = okMessage;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2400);
  }
}

let energyBound = false;

export function bindEnergyDrink() {
  if (location.pathname.startsWith('/sorteio')) return;
  ensureModal();
  document.querySelectorAll('[data-energy-open]').forEach((button) => {
    if (button.dataset.energyBound) return;
    button.dataset.energyBound = '1';
    button.addEventListener('click', openModal);
  });
  if (energyBound) return;
  energyBound = true;
  const modal = document.getElementById('energy-modal');
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  modal.querySelector('[data-energy-close]').addEventListener('click', closeModal);
  document.getElementById('copy-payload').addEventListener('click', () => copyText(payload, 'Pix Copia e Cola copiado.'));
  document.getElementById('copy-key').addEventListener('click', () => copyText(PIX_KEY, 'Chave Pix copiada.'));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) closeModal();
  });
}

export function energyButton(label = 'Buy me an energy drink') {
  return `<button type="button" class="btn btn-energy" data-energy-open>⚡ ${label}</button>`;
}
