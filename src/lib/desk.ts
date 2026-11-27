/**
 * A mesa: onde cada arquivo fica, que janela ele abre e qual endereço
 * cada janela tem. As posições são em % da área da mesa (x é o centro do
 * ícone, y é o topo), e o retrato desfocado ocupa o meio.
 */

export type WinId = string;

/** Projetos com versão no ar aparecem também no Dock. */
export const dockProducts = ['findup', 'aurora', 'sentinela', 'desklens'] as const;

/** Apps que mostram o celular inteiro (miniatura em pé). */
export const tallKinds = new Set(['App mobile', 'Jogo']);

export const positions: Record<string, [x: number, y: number]> = {
  // Esquerda
  findup: [7, 4],
  aurora: [19, 2],
  desklens: [31, 10],
  kura: [8, 27],
  runkind: [20, 31],
  atlas: [32, 35],
  capy: [7, 52],
  'clube-das-professoras': [20, 60],
  'capy-flood': [8, 76],
  qovern: [22, 82],
  // Direita (o aviso de boas-vindas ocupa o canto de cima)
  sentinela: [66, 3],
  sobre: [68, 28],
  'ipb-musica': [69, 53],
  contato: [71, 80],
  revisamed: [80, 18],
  mydevclean: [81, 43],
  cv: [82, 65],
  unipreco: [92, 23],
  enxo: [93, 47],
  danisama: [92, 75],
  // Centro, embaixo
  projetos: [41, 78],
  jogos: [55, 82],
};

/** Endereço de cada janela, para o link funcionar sem JavaScript. */
export const urlFor = (id: WinId) => {
  if (id.startsWith('p-')) return `/portfolio/${id.slice(2)}/`;
  if (id === 'projetos') return '/portfolio/';
  return `/#${id}`;
};

export const kindFilters = [
  { id: 'all', label: 'Todos' },
  { id: 'live', label: 'No ar' },
  { id: 'SaaS', label: 'SaaS' },
  { id: 'Web', label: 'Web' },
  { id: 'App mobile', label: 'Apps mobile' },
  { id: 'App desktop', label: 'Apps desktop' },
  { id: 'Jogo', label: 'Jogos' },
] as const;
