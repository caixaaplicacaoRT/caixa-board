export const THEMES = [
  { id: 'blue', label: '💙 Azul Caixa', group: 'Padrão' },
  { id: 'carnival', label: '🎭 Carnaval', group: 'Datas comemorativas' },
  { id: 'easter', label: '🐣 Páscoa', group: 'Datas comemorativas' },
  { id: 'junina', label: '🎏 Festa Junina', group: 'Datas comemorativas' },
  { id: 'independence', label: '🇧🇷 Independência', group: 'Datas comemorativas' },
  { id: 'halloween', label: '🎃 Halloween', group: 'Datas comemorativas' },
  { id: 'christmas', label: '🎄 Natal', group: 'Datas comemorativas' },
  { id: 'newyear', label: '🎆 Ano Novo', group: 'Datas comemorativas' },
];

export function resolveTheme(choice) {
  return THEMES.find(theme => theme.id === choice)?.id ?? 'blue';
}