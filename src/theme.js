const THEME_KEY = 'sorteador-de-eventos:theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');

export function getThemePreference() {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  return 'system';
}

export function resolveTheme(preference = getThemePreference()) {
  if (preference === 'light' || preference === 'dark') return preference;
  return media.matches ? 'dark' : 'light';
}

export function applyThemePreference(preference = getThemePreference()) {
  const pref = preference === 'light' || preference === 'dark' ? preference : 'system';
  const theme = resolveTheme(pref);
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themePref = pref;
  localStorage.setItem(THEME_KEY, pref);
  document.querySelectorAll('[data-theme-option]').forEach((button) => {
    const active = button.dataset.themeOption === pref;
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    button.classList.toggle('is-active', active);
  });
  return theme;
}

export function themeSwitcherHtml() {
  const pref = getThemePreference();
  return `<div class="theme-switch" role="group" aria-label="Tema">
    ${[['light', 'Claro'], ['dark', 'Escuro'], ['system', 'Sistema']].map(([value, label]) => `
      <button type="button" class="theme-option${pref === value ? ' is-active' : ''}" data-theme-option="${value}" aria-pressed="${pref === value ? 'true' : 'false'}">${label}</button>
    `).join('')}
  </div>`;
}

export function bindThemeSwitcher(root = document) {
  root.querySelectorAll('[data-theme-option]').forEach((button) => {
    button.addEventListener('click', () => applyThemePreference(button.dataset.themeOption));
  });
}

export function initTheme() {
  applyThemePreference(getThemePreference());
  const onChange = () => {
    if (getThemePreference() === 'system') applyThemePreference('system');
  };
  if (media.addEventListener) media.addEventListener('change', onChange);
  else media.addListener(onChange);
}
