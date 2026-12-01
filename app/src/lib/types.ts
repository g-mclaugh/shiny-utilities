export const TCOL: Record<string, string> = {
  normal: '#9fa19f', fire: '#e62829', water: '#2980ef', grass: '#3fa129', electric: '#fac000', ice: '#3dcef3',
  fighting: '#ff8000', poison: '#9141cb', ground: '#915121', flying: '#81b9ef', psychic: '#ef4179', bug: '#91a119',
  rock: '#afa981', ghost: '#704170', dragon: '#5060e1', dark: '#624d4e', steel: '#60a1b8', fairy: '#ef70ef'
};
export const TYPE_LIST = Object.keys(TCOL);
export const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());
export const norm = (n: string) => n.toLowerCase().replace(/[^a-z0-9]/g, '');
export const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
