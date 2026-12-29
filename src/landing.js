import { bindEnergyDrink } from './energy.js';
import { initTheme, toggleTheme } from './theme.js';

initTheme();
bindEnergyDrink();
document.getElementById('themeToggle')?.addEventListener('click', () => {
  const theme = toggleTheme();
  document.getElementById('themeToggle').textContent = theme === 'dark' ? 'Tema claro' : 'Tema escuro';
});
