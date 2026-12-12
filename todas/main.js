// Link de teste: várias obras num link só, com seletor no rodapé.
// Reaproveita as cenas das páginas individuais sem mexer nelas: o importmap troca
// '../comum/xr8.js?v=4' por multi.js, que só registra cada cena.
import { registrar, iniciarMulti } from './multi.js?v=2'

const OBRAS = [
  { pasta: '../zumblick/', cena: 'cena.js?v=5', titulo: 'À Espera D’Água', mini: new URL('mini/zumblick.jpg', import.meta.url).href, dica: 'Aponte para a pintura de Willy Zumblick' },
  { pasta: '../catarina/', cena: 'cena.js?v=2', titulo: 'Santa Catarina', mini: new URL('mini/catarina.jpg', import.meta.url).href, dica: 'Aponte para o quadro de Vera Sabino' },
  { pasta: '../gato/', cena: 'cena.js?v=5', titulo: 'O Gato Preto', mini: new URL('mini/gato.jpg', import.meta.url).href, dica: 'Aponte para o quadro do gato' },
]

for (const o of OBRAS) await registrar(new URL(o.pasta, import.meta.url).href, () => import(o.pasta + o.cena))
iniciarMulti(OBRAS)
