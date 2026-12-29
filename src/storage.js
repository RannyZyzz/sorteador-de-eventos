export const STORAGE_KEY = 'sorteador-de-eventos:v1';

export const DEFAULT_PRIZE_IMAGES = {
  'Kit de brindes': '/prizes/kit-brindes.svg',
  'Fone sem fio': '/prizes/fone-sem-fio.svg',
  'Vale-presente': '/prizes/vale-presente.svg'
};

export const PRIZE_PLACEHOLDER = '/prizes/placeholder.svg';

export function prizeImageSrc(prize) {
  if (prize?.image) return prize.image;
  return DEFAULT_PRIZE_IMAGES[prize?.name] || PRIZE_PLACEHOLDER;
}

export const SAMPLE_PARTICIPANTS = [
  { key: 'P001', name: 'Ana Ribeiro', company: 'Equipe Azul' },
  { key: 'P002', name: 'Bruno Martins', company: 'Equipe Verde' },
  { key: 'P003', name: 'Carla Mendes', company: 'Equipe Azul' },
  { key: 'P004', name: 'Diego Alves', company: 'Equipe Amarela' },
  { key: 'P005', name: 'Elena Costa', company: 'Equipe Verde' },
  { key: 'P006', name: 'Fábio Nunes', company: 'Equipe Azul' },
  { key: 'P007', name: 'Gisele Rocha', company: 'Equipe Amarela' },
  { key: 'P008', name: 'Hugo Pires', company: 'Equipe Verde' },
  { key: 'P009', name: 'Iris Teixeira', company: 'Equipe Azul' },
  { key: 'P010', name: 'João Barbosa', company: 'Equipe Amarela' },
  { key: 'P011', name: 'Karina Lopes', company: 'Equipe Verde' },
  { key: 'P012', name: 'Lucas Freitas', company: 'Equipe Azul' }
];

export function defaultConfig() {
  return {
    title: 'Sorteio de prêmios',
    subtitle: 'Escolha o prêmio e inicie o sorteio',
    winnerText: 'Parabéns!',
    drawButtonText: 'Escolha um prêmio',
    newDrawText: 'Novo sorteio',
    uniqueDraw: true,
    soundEnabled: false,
    countdownSeconds: 3,
    countdownInterval: 1,
    accentColor: '#5B4BFF',
    stageColor: '#1B1464',
    textColor: '#FFFFFF',
    logo: '',
    backgroundImage: '',
    participantsFileName: 'exemplo-participantes.csv',
    days: [
      {
        date: 'Dia do evento',
        prizes: [
          { name: 'Kit de brindes', category: 'Geral', image: DEFAULT_PRIZE_IMAGES['Kit de brindes'] },
          { name: 'Fone sem fio', category: 'Destaque', image: DEFAULT_PRIZE_IMAGES['Fone sem fio'] },
          { name: 'Vale-presente', category: 'Geral', image: DEFAULT_PRIZE_IMAGES['Vale-presente'] }
        ]
      }
    ]
  };
}

export function defaultState() {
  return {
    config: defaultConfig(),
    participants: SAMPLE_PARTICIPANTS.map((row) => ({ ...row })),
    blockedKeys: [],
    history: []
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    const days = (parsed.config?.days || base.config.days).map((day) => ({
      ...day,
      prizes: (day.prizes || []).map((prize) => ({
        ...prize,
        image: prize.image || DEFAULT_PRIZE_IMAGES[prize.name] || ''
      }))
    }));
    return {
      config: { ...base.config, ...(parsed.config || {}), days },
      participants: Array.isArray(parsed.participants) ? parsed.participants : base.participants,
      blockedKeys: Array.isArray(parsed.blockedKeys) ? parsed.blockedKeys.map(String) : [],
      history: Array.isArray(parsed.history) ? parsed.history : []
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  const payload = {
    config: state.config,
    participants: state.participants,
    blockedKeys: [...new Set((state.blockedKeys || []).map(String))],
    history: state.history || []
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  return payload;
}

export function parseCSV(text) {
  const first = String(text || '').split(/\r?\n/).find(Boolean) || '';
  const delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const source = String(text || '');
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === '"') {
      if (quoted && next === '"') {
        cell += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (ch === delim && !quoted) {
      row.push(cell);
      cell = '';
    } else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(cell);
      if (row.some((value) => value.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    if (row.some((value) => value.trim() !== '')) rows.push(row);
  }
  if (!rows.length) return [];
  const headers = rows[0].map((header) => header.trim());
  const looksLikeHeader = headers.some((header) => /nome|name|grupo|empresa|chave|key/i.test(header));
  if (!looksLikeHeader) {
    return rows.map((cols, index) => ({
      nome: (cols[0] || '').trim(),
      grupo: (cols[1] || '').trim(),
      chave: (cols[2] || `L${String(index + 1).padStart(3, '0')}`).trim()
    }));
  }
  return rows.slice(1).map((cols) => Object.fromEntries(headers.map((header, index) => [header, (cols[index] ?? '').trim()])));
}

export function normalizeParticipants(rows) {
  return rows
    .map((row, index) => {
      const name = String(row.name || row.nome || row.Nome || row['Nome Completo'] || '').trim();
      const company = String(row.company || row.grupo || row.empresa || row.Grupo || row.Empresa || '').trim();
      const key = String(row.key || row.chave || row.chaveUnica || row.Chave || `P${String(index + 1).padStart(3, '0')}`).trim();
      return { key, name, company };
    })
    .filter((person) => person.name);
}

export function parsePastedList(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const parts = line.split(/[;,\t]/).map((part) => part.trim());
      return {
        name: parts[0],
        company: parts[1] || '',
        key: parts[2] || `P${String(index + 1).padStart(3, '0')}`
      };
    })
    .filter((person) => person.name);
}

export function historyToCsv(history) {
  const header = 'nome;grupo;chave;premio;quando';
  const lines = (history || []).map((item) =>
    [item.name, item.company, item.key, item.prize, item.at]
      .map((value) => `"${String(value || '').replace(/"/g, '""')}"`)
      .join(';')
  );
  return [header, ...lines].join('\n');
}

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}
