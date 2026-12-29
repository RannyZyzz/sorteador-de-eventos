import { bindEnergyDrink } from './energy.js';
import {
  escapeHtml,
  historyToCsv,
  loadState,
  normalizeParticipants,
  parseCSV,
  parsePastedList,
  saveState
} from './storage.js';
import { initTheme, toggleTheme } from './theme.js';

initTheme();

const state = loadState();

function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2800);
}

function persist() {
  saveState(state);
}

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function download(text, name, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function render() {
  const { config } = state;
  document.getElementById('app').innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" href="/">
          <img src="/favicon.svg" alt="" width="36" height="36">
          <span>Sorteador de Eventos</span>
        </a>
        <div class="top-actions">
          <button type="button" class="btn btn-ghost" id="themeToggle">Tema</button>
          <button type="button" class="btn btn-energy" data-energy-open>⚡ Buy me an energy drink</button>
          <button type="button" class="btn btn-secondary" id="exportConfig">Exportar</button>
          <button type="button" class="btn btn-primary" id="saveTop">Salvar</button>
          <a class="btn btn-primary" href="/sorteio" id="openDraw">Abrir telão</a>
        </div>
      </header>
      <main class="admin">
        <section class="hero-admin">
          <p class="kicker">Configuração · /config</p>
          <h1>Prepare o seu sorteio</h1>
          <p>Qualquer pessoa, empresa, igreja ou escola pode definir prêmios, logo e cores. Os dados ficam só neste navegador.</p>
        </section>

        <section class="panel">
          <div class="panel-title"><h2>1. Identidade do evento</h2></div>
          <div class="grid grid-2">
            <label class="field"><span>Título no telão</span><input id="title" value="${escapeHtml(config.title)}"></label>
            <label class="field"><span>Subtítulo</span><input id="subtitle" value="${escapeHtml(config.subtitle || '')}"></label>
            <label class="field"><span>Texto do ganhador</span><input id="winnerText" value="${escapeHtml(config.winnerText)}"></label>
            <label class="field"><span>Texto do botão</span><input id="drawButtonText" value="${escapeHtml(config.drawButtonText)}"></label>
            <label class="field color-field"><span>Cor de destaque</span><input id="accentColor" type="color" value="${escapeHtml(config.accentColor)}"></label>
            <label class="field color-field"><span>Cor do telão</span><input id="stageColor" type="color" value="${escapeHtml(config.stageColor)}"></label>
            <label class="field"><span>Logo do evento</span><input id="logoFile" type="file" accept="image/*">${config.logo ? `<img class="logo-preview-img" src="${config.logo}" alt="Prévia do logo">` : '<span class="help">Envie o logo da sua marca.</span>'}</label>
            <label class="field"><span>Imagem de fundo do telão</span><input id="bgFile" type="file" accept="image/*"><span class="help">Opcional. Sem imagem, o telão usa a cor escolhida.</span></label>
          </div>
        </section>

        <section class="panel">
          <div class="panel-title"><h2>2. Prêmios</h2><button type="button" class="btn btn-secondary" id="addDay">+ Adicionar dia</button></div>
          <div id="days" class="days">
            ${config.days.map((day, dayIndex) => `
              <article class="day-card">
                <div class="day-head">
                  <strong>Dia ${dayIndex + 1}</strong>
                  <div class="row">
                    <label class="field"><span>Data ou rótulo</span><input data-day-date="${dayIndex}" value="${escapeHtml(day.date)}"></label>
                    <button type="button" class="btn btn-danger" data-remove-day="${dayIndex}">Remover dia</button>
                  </div>
                </div>
                <div class="prizes">
                  ${day.prizes.map((prize, prizeIndex) => `
                    <div class="prize-editor">
                      <div class="prize-thumb">${prize.image ? `<img src="${prize.image}" alt="">` : '<div class="empty">Sem imagem</div>'}</div>
                      <label class="field"><span>Nome do prêmio</span><input data-prize-name="${dayIndex}:${prizeIndex}" value="${escapeHtml(prize.name)}"></label>
                      <label class="field"><span>Categoria</span><input data-prize-category="${dayIndex}:${prizeIndex}" value="${escapeHtml(prize.category || 'Geral')}"></label>
                      <label class="btn btn-ghost">Imagem<input type="file" accept="image/*" data-prize-file="${dayIndex}:${prizeIndex}" hidden></label>
                      <button type="button" class="btn btn-danger" data-remove-prize="${dayIndex}:${prizeIndex}">Remover</button>
                    </div>`).join('')}
                </div>
                <button type="button" class="btn btn-secondary" data-add-prize="${dayIndex}">+ Adicionar prêmio</button>
              </article>`).join('')}
          </div>
        </section>

        <section class="panel">
          <div class="panel-title"><h2>3. Participantes</h2></div>
          <div class="filebox">
            <label class="field"><span>Importar CSV</span><input type="file" id="participantsFile" accept=".csv,text/csv"></label>
            <p class="help">Use o arquivo <a href="/exemplo-participantes.csv" download>exemplo-participantes.csv</a> com as colunas nome, grupo e chave.</p>
          </div>
          <label class="field" style="margin-top:14px"><span>Ou cole a lista (um nome por linha)</span>
            <textarea id="pasteList" rows="6" placeholder="Ana Ribeiro;Equipe Azul;P001&#10;Bruno Martins"></textarea>
          </label>
          <div class="row" style="margin-top:10px">
            <button type="button" class="btn btn-secondary" id="applyPaste">Usar lista colada</button>
            <span class="status">${state.participants.length} participante(s) neste navegador</span>
          </div>
          <label class="row" style="margin-top:14px;font-weight:800">
            <input type="checkbox" id="uniqueDraw" ${config.uniqueDraw ? 'checked' : ''}>
            Não repetir ganhador
          </label>
        </section>

        <section class="panel">
          <div class="panel-title"><h2>4. Telão e sorteio</h2></div>
          <div class="grid grid-2">
            <label class="field"><span>Contagem regressiva (segundos)</span>
              <select id="countdown">${[1,2,3,4,5,6,7,8,9,10].map((n) => `<option value="${n}" ${n === Number(config.countdownSeconds) ? 'selected' : ''}>${n}</option>`).join('')}</select>
            </label>
            <label class="row" style="align-self:end;font-weight:800">
              <input type="checkbox" id="soundEnabled" ${config.soundEnabled ? 'checked' : ''}>
              Som opcional no telão
            </label>
          </div>
        </section>

        <section class="panel">
          <div class="panel-title">
            <h2>5. Histórico de ganhadores</h2>
            <div class="row">
              <button type="button" class="btn btn-secondary" id="exportHistory">Exportar CSV</button>
              <button type="button" class="btn btn-ghost" id="clearHistory">Limpar histórico</button>
            </div>
          </div>
          ${state.history.length ? `<div class="history-list">${state.history.map((item) => `
            <article class="history-item"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.prize)}</span><small>${escapeHtml(item.at)}</small></article>
          `).join('')}</div>` : '<p class="help">Nenhum ganhador registrado ainda.</p>'}
          <p class="help">${state.blockedKeys.length} chave(s) já sorteada(s).</p>
        </section>

        <div class="actions">
          <button type="button" class="btn btn-primary launch" id="save">Salvar configuração</button>
          <a class="btn btn-secondary launch" href="/sorteio">Abrir /sorteio</a>
        </div>
      </main>
      <footer class="site-footer">
        <p>Os dados permanecem neste navegador.</p>
        <button type="button" class="btn btn-energy" data-energy-open>⚡ Buy me an energy drink</button>
      </footer>
    </div>`;
  bind();
  bindEnergyDrink();
}

function collectForm() {
  state.config.title = document.getElementById('title').value.trim() || 'Sorteio de prêmios';
  state.config.subtitle = document.getElementById('subtitle').value.trim();
  state.config.winnerText = document.getElementById('winnerText').value.trim() || 'Parabéns!';
  state.config.drawButtonText = document.getElementById('drawButtonText').value.trim() || 'Escolha um prêmio';
  state.config.accentColor = document.getElementById('accentColor').value;
  state.config.stageColor = document.getElementById('stageColor').value;
  state.config.countdownSeconds = Number(document.getElementById('countdown').value) || 3;
  state.config.uniqueDraw = document.getElementById('uniqueDraw').checked;
  state.config.soundEnabled = document.getElementById('soundEnabled').checked;
}

function bind() {
  document.getElementById('themeToggle').onclick = () => toggleTheme();
  document.getElementById('save').onclick = saveAll;
  document.getElementById('saveTop').onclick = saveAll;
  document.getElementById('openDraw').onclick = (event) => {
    event.preventDefault();
    saveAll();
    location.href = '/sorteio';
  };
  document.getElementById('exportConfig').onclick = () => {
    collectForm();
    download(JSON.stringify({ config: state.config, participants: state.participants }, null, 2), 'sorteador-config.json', 'application/json');
  };
  document.getElementById('addDay').onclick = () => {
    collectForm();
    state.config.days.push({ date: '', prizes: [{ name: 'Novo prêmio', category: 'Geral', image: '' }] });
    persist();
    render();
  };
  document.getElementById('uniqueDraw').onchange = () => collectForm();
  document.getElementById('soundEnabled').onchange = () => collectForm();
  document.getElementById('countdown').onchange = () => collectForm();
  document.querySelectorAll('[data-day-date]').forEach((input) => {
    input.oninput = () => { state.config.days[Number(input.dataset.dayDate)].date = input.value; };
  });
  document.querySelectorAll('[data-remove-day]').forEach((button) => {
    button.onclick = () => {
      collectForm();
      state.config.days.splice(Number(button.dataset.removeDay), 1);
      persist();
      render();
    };
  });
  document.querySelectorAll('[data-add-prize]').forEach((button) => {
    button.onclick = () => {
      collectForm();
      state.config.days[Number(button.dataset.addPrize)].prizes.push({ name: 'Novo prêmio', category: 'Geral', image: '' });
      persist();
      render();
    };
  });
  document.querySelectorAll('[data-remove-prize]').forEach((button) => {
    button.onclick = () => {
      collectForm();
      const [dayIndex, prizeIndex] = button.dataset.removePrize.split(':').map(Number);
      state.config.days[dayIndex].prizes.splice(prizeIndex, 1);
      persist();
      render();
    };
  });
  document.querySelectorAll('[data-prize-name]').forEach((input) => {
    input.oninput = () => {
      const [dayIndex, prizeIndex] = input.dataset.prizeName.split(':').map(Number);
      state.config.days[dayIndex].prizes[prizeIndex].name = input.value;
    };
  });
  document.querySelectorAll('[data-prize-category]').forEach((input) => {
    input.oninput = () => {
      const [dayIndex, prizeIndex] = input.dataset.prizeCategory.split(':').map(Number);
      state.config.days[dayIndex].prizes[prizeIndex].category = input.value;
    };
  });
  document.querySelectorAll('[data-prize-file]').forEach((input) => {
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      const [dayIndex, prizeIndex] = input.dataset.prizeFile.split(':').map(Number);
      state.config.days[dayIndex].prizes[prizeIndex].image = await fileToDataURL(file);
      persist();
      render();
    };
  });
  document.getElementById('logoFile').onchange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    collectForm();
    state.config.logo = await fileToDataURL(file);
    persist();
    render();
  };
  document.getElementById('bgFile').onchange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    collectForm();
    state.config.backgroundImage = await fileToDataURL(file);
    persist();
    render();
  };
  document.getElementById('participantsFile').onchange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const rows = normalizeParticipants(parseCSV(await file.text()));
    if (!rows.length) return toast('Nenhum participante encontrado no CSV.');
    collectForm();
    state.participants = rows;
    state.config.participantsFileName = file.name;
    persist();
    render();
    toast(`${rows.length} participante(s) importado(s).`);
  };
  document.getElementById('applyPaste').onclick = () => {
    const rows = parsePastedList(document.getElementById('pasteList').value);
    if (!rows.length) return toast('Cole ao menos um nome.');
    collectForm();
    state.participants = rows;
    state.config.participantsFileName = 'lista-colada';
    persist();
    render();
    toast(`${rows.length} participante(s) adicionados.`);
  };
  document.getElementById('exportHistory').onclick = () => {
    download(historyToCsv(state.history), 'ganhadores.csv', 'text/csv');
  };
  document.getElementById('clearHistory').onclick = () => {
    collectForm();
    state.history = [];
    state.blockedKeys = [];
    persist();
    render();
    toast('Histórico limpo.');
  };
}

function saveAll() {
  collectForm();
  persist();
  toast('Configuração salva neste navegador.');
}

render();
