import { launchConfetti } from './confetti.js';
import { pickWinner } from './draw.js';
import { playShuffle, playTick, playWin } from './sound.js';
import { escapeHtml, loadState, prizeImageSrc, saveState } from './storage.js';
import { initTheme } from './theme.js';

initTheme();

const app = document.getElementById('app');
let state = loadState();
let selected = null;
let running = false;

window.addEventListener('storage', () => {
  if (!running) {
    state = loadState();
    renderSelection();
  }
});

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

function stageStyle() {
  const bg = state.config.backgroundImage
    ? `background-image:url('${state.config.backgroundImage}');background-size:cover;background-position:center;`
    : '';
  return `style="--accent:${state.config.accentColor};--stage:${state.config.stageColor};--stage-text:${state.config.textColor || '#fff'};${bg}"`;
}

function logoHtml() {
  return state.config.logo
    ? `<img class="stage-logo" src="${state.config.logo}" alt="Logo do evento">`
    : `<div class="stage-logo-fallback">Sorteador de Eventos</div>`;
}

function prizeVisual(prize) {
  return `<img src="${prizeImageSrc(prize)}" alt="">`;
}

function controls({ discreet = false } = {}) {
  return `
    <div class="stage-nav ${discreet ? 'is-discreet' : ''}">
      <a class="stage-btn" href="/config">Configurações</a>
      <a class="stage-btn" href="/">Site</a>
    </div>
    <div class="stage-controls ${discreet ? 'is-discreet' : ''}">
      <button type="button" class="btn btn-ghost stage-btn" id="soundToggle" aria-pressed="${state.config.soundEnabled ? 'true' : 'false'}">${state.config.soundEnabled ? 'Som ligado' : 'Som desligado'}</button>
      <button type="button" class="fullscreen-btn" id="fullscreenBtn" aria-label="Alternar tela cheia">⛶</button>
    </div>`;
}

function bindChrome() {
  document.getElementById('fullscreenBtn')?.addEventListener('click', toggleFullscreen);
  document.getElementById('soundToggle')?.addEventListener('click', () => {
    state.config.soundEnabled = !state.config.soundEnabled;
    saveState(state);
    if (!running) renderSelection();
    else document.getElementById('soundToggle').textContent = state.config.soundEnabled ? 'Som ligado' : 'Som desligado';
  });
}

function syncFullscreenClass() {
  document.body.classList.toggle('is-fullscreen', Boolean(document.fullscreenElement));
}

document.addEventListener('fullscreenchange', syncFullscreenClass);

function renderSelection() {
  running = false;
  document.body.classList.remove('is-drawing');
  app.innerHTML = `
    <div class="stage selection-stage" ${stageStyle()}>
      <div class="selection-content">
        <header class="stage-header">
          ${logoHtml()}
          <h1 class="stage-title">${escapeHtml(state.config.title)}</h1>
          <p class="stage-subtitle">${escapeHtml(state.config.subtitle || '')}</p>
        </header>
        <section class="selection-card">
          ${state.config.days.map((day, dayIndex) => `
            <div class="day-section">
              <div class="day-label">Dia ${dayIndex + 1} · ${escapeHtml(day.date)}</div>
              <div class="prize-grid">
                ${day.prizes.map((prize, prizeIndex) => `
                  <button type="button" class="prize-option" data-select-prize="${dayIndex}:${prizeIndex}">
                    <span class="pill">${escapeHtml(prize.category || 'Geral')}</span>
                    ${prizeVisual(prize)}
                    <div class="prize-name"><span class="radio"></span>${escapeHtml(prize.name)}</div>
                  </button>`).join('')}
              </div>
            </div>`).join('')}
          <div class="selection-bottom">
            <div class="file-status">${state.participants.length} participante(s) · ${escapeHtml(state.config.participantsFileName || 'lista local')}</div>
            <button type="button" id="drawBtn" class="draw-button" disabled>${escapeHtml(state.config.drawButtonText)}</button>
          </div>
        </section>
      </div>
      ${controls()}
    </div>`;
  document.querySelectorAll('[data-select-prize]').forEach((button) => {
    button.onclick = () => {
      document.querySelectorAll('.prize-option').forEach((item) => item.classList.remove('selected'));
      button.classList.add('selected');
      const [dayIndex, prizeIndex] = button.dataset.selectPrize.split(':').map(Number);
      selected = {
        ...state.config.days[dayIndex].prizes[prizeIndex],
        dayIndex,
        prizeIndex,
        date: state.config.days[dayIndex].date
      };
      const drawBtn = document.getElementById('drawBtn');
      drawBtn.disabled = false;
      drawBtn.textContent = `Sortear ${selected.name}`;
    };
  });
  document.getElementById('drawBtn').onclick = () => selected && runDraw(selected);
  bindChrome();
}

async function runDraw(prize) {
  running = true;
  document.body.classList.add('is-drawing');
  const names = state.participants.map((person) => person.name);
  app.innerHTML = `
    <div class="stage shuffle-stage" ${stageStyle()}>
      ${logoHtml()}
      <p class="kicker light">Sorteando ${escapeHtml(prize.name)}</p>
      <div class="shuffle-name" id="shuffleName">${escapeHtml(names[0] || 'Preparando...')}</div>
      ${controls({ discreet: true })}
    </div>`;
  bindChrome();
  const shuffleName = document.getElementById('shuffleName');
  for (let i = 0; i < 18; i += 1) {
    const name = names[i % Math.max(names.length, 1)] || 'Participante';
    shuffleName.textContent = name;
    playShuffle(state.config.soundEnabled);
    await wait(70 + i * 8);
  }

  for (let n = Number(state.config.countdownSeconds) || 3; n >= 1; n -= 1) {
    playTick(state.config.soundEnabled);
    app.innerHTML = `
      <div class="stage countdown-stage" ${stageStyle()}>
        ${logoHtml()}
        <div class="countdown-number">${n}</div>
        <div class="countdown-meta">${escapeHtml(prize.name)}</div>
        ${controls({ discreet: true })}
      </div>`;
    bindChrome();
    await wait((Number(state.config.countdownInterval) || 1) * 1000);
  }

  try {
    const winner = pickWinner(state.participants, state.blockedKeys, state.config.uniqueDraw);
    if (state.config.uniqueDraw) state.blockedKeys.push(String(winner.key));
    state.history.unshift({
      name: winner.name,
      company: winner.company,
      key: winner.key,
      prize: prize.name,
      at: new Date().toLocaleString('pt-BR')
    });
    saveState(state);
    renderWinner(prize, winner);
  } catch (error) {
    running = false;
    document.body.classList.remove('is-drawing');
    alert(error.message || 'Não foi possível realizar o sorteio.');
    renderSelection();
  }
}

function renderWinner(prize, winner) {
  running = false;
  document.body.classList.remove('is-drawing');
  playWin(state.config.soundEnabled);
  app.innerHTML = `
    <div class="stage winner-stage" ${stageStyle()}>
      <main class="winner-main">
        ${logoHtml()}
        <h1 class="winner-heading">${escapeHtml(state.config.winnerText)}</h1>
        <section class="winner-card">
          <div class="winner-product">${prizeVisual(prize)}</div>
          <div class="winner-info">
            <div class="winner-tag">Ganhador(a) · ${escapeHtml(prize.category || 'Geral')}</div>
            <div class="winner-name">${escapeHtml(winner.name)}</div>
            <div class="winner-company">${escapeHtml(winner.company || '')}</div>
            <div class="winner-prize-label">Prêmio</div>
            <div class="winner-prize">${escapeHtml(prize.name)}</div>
            <button type="button" id="newDraw" class="next-btn">${escapeHtml(state.config.newDrawText)}</button>
          </div>
        </section>
      </main>
      ${controls()}
    </div>`;
  document.getElementById('newDraw').onclick = () => renderSelection();
  bindChrome();
  launchConfetti(document.getElementById('confetti'));
}

renderSelection();
