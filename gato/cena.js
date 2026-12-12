// Quadro Gato (Robert): fundo vermelho cobre o quadro e o gato animado (GIF em folha de quadros) aparece por cima.
// Unidade: 1 = largura do quadro impresso.
import { iniciarXR, THREE, textura, plano } from '../comum/xr8.js?v=4'

const COLS = 3, LINHAS = 3, QUADROS = 9, MS_POR_QUADRO = 130
const LARG_GATO = 1.236, ALT_GATO = LARG_GATO * 494 / 512
let folha = null

iniciarXR({
  estabilizarVideo: true,
  alvo: './alvo8w/', nome: 'gato', arte: { recorteLarg: 0.75, altura: 1 },
  montar(grupo) {
    const fundo = plano(textura('./fundo.png'), { transparent: false })
    fundo.scale.set(1.01, 1.01, 1)
    fundo.position.z = 0.002
    fundo.renderOrder = 1
    grupo.add(fundo)

    folha = textura('./gato_quadros.png?v=1')
    folha.repeat.set(1 / COLS, 1 / LINHAS)
    const gato = plano(folha)
    gato.scale.set(LARG_GATO, ALT_GATO, 1)
    // alinhado pelos olhos do gato impresso
    gato.position.set(0.049, -0.136, 0.05)
    gato.renderOrder = 2
    grupo.add(gato)
    mostrarQuadro(0)
  },
  aCadaQuadro(t) {
    mostrarQuadro(Math.floor((t * 1000) / MS_POR_QUADRO) % QUADROS)
  },
})

function mostrarQuadro(i) {
  if (!folha) return
  const c = i % COLS, l = Math.floor(i / COLS)
  folha.offset.set(c / COLS, 1 - (l + 1) / LINHAS)
}
