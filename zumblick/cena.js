// Zumblick: a pintura vira uma janela. O fundo e os personagens ficam atrás do quadro, em
// profundidades diferentes (parallax), com animações sutis de respiração e cabeça.
// Posições e animações vêm do projeto do Lens Studio (Zumblick_Janela_Parallax_v1),
// em unidades do Lens Studio (altura do quadro = 20). Aqui 1 = largura do quadro.
import { iniciarXR, THREE, textura, plano } from '../comum/xr8.js?v=4'

const LARG = 800 * 20 / 598          // largura do quadro em unidades do Lens Studio
const K = 1 / LARG
const MEIA_L = LARG / 2, MEIA_A = 10

// nome: [x, y, z, largura, altura] (Lens Studio)
const CAMADAS = {"mulher_esquerda_corpo": [-8.7007, -3.4515, -2.4, 6.3278, 9.9231], "idosa_cabeca": [-0.4208, 3.0219, -4.596, 3.7487, 4.0548], "jarro_corpo": [6.821, -1.4854, -5.4, 4.2607, 4.6125], "menino_banco_cabeca": [1.1412, 1.8334, -3.796, 2.9559, 3.0681], "mulher_direita_cabeca": [8.1814, 3.3163, -5.996, 3.0184, 3.773], "mulher_esquerda_cabeca": [-9.1501, -0.1258, -2.396, 2.7684, 3.2717], "menino_frente_corpo": [-4.6602, -5.114, -1.4, 4.5031, 8.9015], "mulher_direita_corpo": [10.5842, 0.8737, -6.0, 10.6041, 8.658], "menino_frente_cabeca": [-5.0442, -1.9199, -1.396, 2.6181, 2.5832], "idosa_corpo": [-1.4536, -0.5547, -4.6, 6.3499, 11.1315], "menino_banco_maos": [-0.8606, -2.9559, -3.798, 2.0953, 1.9457], "menino_banco_corpo": [1.6837, -1.9831, -3.8, 7.3336, 10.7759]}
const FUNDO = [0, 0, -8, 53.5117, 40.0502]
const ORDEM = ['mulher_direita_corpo', 'mulher_direita_cabeca', 'jarro_corpo', 'idosa_corpo', 'idosa_cabeca',
  'menino_banco_corpo', 'menino_banco_maos', 'menino_banco_cabeca', 'mulher_esquerda_corpo', 'mulher_esquerda_cabeca',
  'menino_frente_corpo', 'menino_frente_cabeca']

// Mesmo roteiro do AnimacaoSutil.js da lente
const PERSONAGENS = [
  { corpo: 'mulher_direita_corpo', pivo: [10.584239, -3.455268], pecas: [{ nome: 'mulher_direita_cabeca', pivo: [8.062291, 1.747492], graus: 4.5, periodo: 6.0, fase: 2.1, sobe: 0 }], resp: { amp: 0.022, periodo: 4.4, fase: 0 }, balanco: { graus: 0.8, periodo: 7.5, fase: 1.0 } },
  { corpo: 'jarro_corpo', pivo: [6.820966, -3.791597], pecas: [] },
  { corpo: 'idosa_corpo', pivo: [-1.453595, -6.120401], pecas: [{ nome: 'idosa_cabeca', pivo: [-0.306020, 1.415343], graus: 4.0, periodo: 3.8, fase: 0.4, sobe: 0.06 }], resp: { amp: 0.02, periodo: 5.2, fase: 1.3 }, balanco: { graus: 1.2, periodo: 6.8, fase: 0 } },
  { corpo: 'menino_banco_corpo', pivo: [1.683737, -7.371028], pecas: [
    { nome: 'menino_banco_maos', pivo: [1.496656, -2.132734], graus: 6.0, periodo: 1.7, fase: 0.2, sobe: 0 },
    { nome: 'menino_banco_cabeca', pivo: [1.346990, 0.336747], graus: -3.5, periodo: 4.8, fase: 3.0, sobe: 0.1 }],
    resp: { amp: 0.03, periodo: 3.2, fase: 0.7 }, balanco: { graus: 0.6, periodo: 5.0, fase: 2.0 } },
  { corpo: 'mulher_esquerda_corpo', pivo: [-8.700669, -8.413043], pecas: [{ nome: 'mulher_esquerda_cabeca', pivo: [-8.988294, -1.653846], graus: 6.0, periodo: 3.4, fase: 1.1, sobe: 0 }], resp: { amp: 0.024, periodo: 4.6, fase: 2.4 }, balanco: { graus: 1.6, periodo: 5.6, fase: 0.5 } },
  { corpo: 'menino_frente_corpo', pivo: [-4.660222, -9.564799], pecas: [{ nome: 'menino_frente_cabeca', pivo: [-4.956940, -3.106814], graus: -7.0, periodo: 4.0, fase: 0, sobe: 0.05 }], resp: { amp: 0.03, periodo: 3.0, fase: 1.8 }, balanco: { graus: 1.0, periodo: 4.2, fase: 1.5 } },
]

const malhas = {}
// Recorte pela moldura: quatro planos que passam pela câmera e pelas bordas do quadro.
// Faz o mesmo papel do oclusor, sem depender do buffer de profundidade do celular.
const planos = [new THREE.Plane(), new THREE.Plane(), new THREE.Plane(), new THREE.Plane()]
const _inv = new THREE.Matrix4(), _cam = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _dentro = new THREE.Vector3()
const CANTOS = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => new THREE.Vector3(x * MEIA_L * K, y * MEIA_A * K, 0))
function atualizarRecorte(grupo, camera) {
  camera.updateMatrixWorld()
  _inv.copy(grupo.matrixWorld).invert()
  _cam.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_inv)   // câmera no espaço do quadro
  _dentro.copy(_cam).multiplyScalar(-1)                               // ponto atrás do centro da janela
  for (let i = 0; i < 4; i++) {
    _a.copy(CANTOS[i]); _b.copy(CANTOS[(i + 1) % 4])
    const pl = planos[i].setFromCoplanarPoints(_cam, _a, _b)
    if (pl.distanceToPoint(_dentro) < 0) pl.negate()
    pl.applyMatrix4(grupo.matrixWorld)
  }
}
const itens = []
const RAD = Math.PI / 180, DOIS_PI = Math.PI * 2

function colocar(m, [x, y, z, w, h]) {
  m.position.set(x * K, y * K, z * K)
  m.scale.set(w * K, h * K, 1)
}

iniciarXR({
  estabilizarVideo: true,
  alvo: './alvo8w/', nome: 'zumblick', arte: { recorteLarg: 797 / 800, altura: 598 / 800 },
  montar(grupo) {
    // 1) moldura vira janela: quatro retângulos que só escrevem profundidade, em volta do quadro
    const oclusor = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true })
    const G = 300
    const bordas = new URLSearchParams(location.search).get('oclusor') === '0' ? [] : [[0, MEIA_A + G / 2, 2 * MEIA_L + 2 * G, G], [0, -MEIA_A - G / 2, 2 * MEIA_L + 2 * G, G],
      [-MEIA_L - G / 2, 0, G, 2 * MEIA_A], [MEIA_L + G / 2, 0, G, 2 * MEIA_A]]
    bordas.forEach(([x, y, w, h]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), oclusor)
      colocar(m, [x, y, 0.02, w, h])
      m.renderOrder = -10
      grupo.add(m)
    })
    if (new URLSearchParams(location.search).has('contorno')) {
      const g = new THREE.BufferGeometry().setFromPoints(CANTOS.concat([CANTOS[0]]).map((v) => v.clone().setZ(0.01)))
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x00ff00, depthTest: false, transparent: true }))
      l.renderOrder = 999
      grupo.add(l)
    }
    // 2) fundo (com as áreas dos personagens preenchidas)
    const fundo = plano(textura('./camadas/fundo.png?v=1'), { clippingPlanes: planos, opacity: new URLSearchParams(location.search).has('contorno') ? 0.5 : 1 })
    colocar(fundo, FUNDO)
    fundo.renderOrder = 0
    grupo.add(fundo)
    // 3) personagens, do mais distante para o mais próximo
    ORDEM.forEach((nome, i) => {
      const m = plano(textura('./camadas/' + nome + '.png?v=1'), { clippingPlanes: planos })
      colocar(m, CAMADAS[nome])
      m.renderOrder = 1 + i
      grupo.add(m)
      malhas[nome] = m
    })
    // animação: guarda a posição de base de cada peça (em unidades do Lens Studio)
    for (const c of PERSONAGENS) {
      const base = (n) => { const [x, y, z, w, h] = CAMADAS[n]; return { m: malhas[n], x, y, z, w, h } }
      const onda0 = (p, f) => ({ w: DOIS_PI / p, f })
      itens.push({
        px: c.pivo[0], py: c.pivo[1], corpo: base(c.corpo),
        resp: c.resp ? { amp: c.resp.amp, o: onda0(c.resp.periodo, c.resp.fase) } : null,
        bal: c.balanco ? { a: c.balanco.graus * RAD, o: onda0(c.balanco.periodo, c.balanco.fase) } : null,
        pecas: c.pecas.map((q) => {
          const b = base(q.nome)
          return { b, qx: q.pivo[0], qy: q.pivo[1], dx: b.x - q.pivo[0], dy: b.y - q.pivo[1], a: q.graus * RAD,
            o: onda0(q.periodo, q.fase), sobe: q.sobe || 0, os: onda0(q.periodo * 0.5, q.fase + 0.3) }
        }),
      })
    }
  },
  aCadaQuadro(t, { grupo, camera }) {
    atualizarRecorte(grupo, camera)
    animar(t)
  },
})

function onda(t, o) {
  const w = o.w * (t + o.f)
  return 0.82 * Math.sin(w) + 0.18 * Math.sin(2.37 * w + 1.3)
}

function animar(t) {
  for (const it of itens) {
    const { px, py } = it
    let sx = 1, sy = 1
    if (it.resp) {
      const r = it.resp.amp * (0.5 + 0.5 * onda(t, it.resp.o))
      sy = 1 + r
      sx = 1 + r * 0.35
    }
    const bal = it.bal ? it.bal.a * onda(t, it.bal.o) : 0
    const cb = Math.cos(bal), sb = Math.sin(bal)
    const b = it.corpo
    const x = (b.x - px) * sx, y = (b.y - py) * sy
    b.m.position.set((px + x * cb - y * sb) * K, (py + x * sb + y * cb) * K, b.z * K)
    b.m.scale.set(b.w * sx * K, b.h * sy * K, 1)
    b.m.rotation.z = bal
    for (const pc of it.pecas) {
      const hx = (pc.qx - px) * sx, hy = (pc.qy - py) * sy
      const ang = bal + pc.a * onda(t, pc.o)
      const ca = Math.cos(ang), sa = Math.sin(ang)
      const dx = pc.dx * sx, dy = pc.dy * sy
      const subir = pc.sobe ? pc.sobe * (0.5 + 0.5 * onda(t, pc.os)) : 0
      const q = pc.b
      q.m.position.set((px + hx * cb - hy * sb + dx * ca - dy * sa) * K, (py + hx * sb + hy * cb + dx * sa + dy * ca + subir) * K, q.z * K)
      q.m.scale.set(q.w * sx * K, q.h * sy * K, 1)
      q.m.rotation.z = ang
    }
  }
}
