// Santa Catarina de Alexandria (Vera Sabino): o quadro vira uma janela funda.
// Camadas escalonadas em profundidade atrás da moldura (parallax), com piscar de olhos,
// cabeça do pássaro virando, ramo balançando, auréola girando devagar e respiração.
// Unidades das camadas: altura do quadro = 20 (como no Zumblick). Aqui 1 = largura do quadro.
import { iniciarXR, THREE, textura, plano } from '../comum/xr8.js?v=4'

const K = 1 / 20
const MEIA = 10
const L = 32   // distância de referência: de frente, a esta distância, tudo coincide com o impresso

// nome: [x, y, largura, altura, giro em graus]
const CAMADAS = {"fundo": [0, 0, 34.0, 34.0, 0], "aureola": [-0.5191, 4.1666, 12.3322, 12.2827, -0.426], "corpo": [-0.0684, -3.2422, 23.8477, 25.0781, 0.0], "roda": [2.3145, -7.3828, 20.7617, 9.6875, 0.0], "ramo": [-5.6055, -1.437, 8.3854, 15.3118, 2.57], "passaro": [1.033, -8.4088, 5.767, 6.7892, -0.074], "cabeca0": [0.1758, -5.9804, 3.3203, 1.9454, 0.0], "cabeca1": [0.0295, -5.878, 3.0278, 2.1502, 0.0], "cabeca2": [0.0149, -5.9073, 2.9985, 2.0917, 0.0], "cabeca3": [0.088, -5.7171, 3.1448, 2.472, 0.0], "cabeca4": [0.1246, -5.9366, 3.2179, 2.0331, 0.0], "olhos_fechados": [-1.4453, 3.877, 3.75, 2.2461, 0.0]}
// profundidade atrás da moldura (mais fundo que o Zumblick, onde o fundo ficava a 8)
const FUNDO = 16
const PROF = { fundo: FUNDO, aureola: 11, corpo: 8, olhos_fechados: 7.98, roda: 5.5, ramo: 3.5, passaro: 2.5,
  cabeca0: 2.48, cabeca1: 2.48, cabeca2: 2.48, cabeca3: 2.48, cabeca4: 2.48 }
const ORDEM = ['fundo', 'aureola', 'corpo', 'olhos_fechados', 'roda', 'ramo', 'passaro', 'cabeca0', 'cabeca1', 'cabeca2', 'cabeca3', 'cabeca4']

const PIVO_RAMO = [-5.6, -3.77]       // a mão que segura o ramo
const BASE_CORPO = -MEIA              // a respiração estica a partir da base do quadro

const malhas = {}
const planos = [new THREE.Plane(), new THREE.Plane(), new THREE.Plane(), new THREE.Plane()]
const _inv = new THREE.Matrix4(), _cam = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _dentro = new THREE.Vector3()
const CANTOS = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => new THREE.Vector3(x * MEIA * K, y * MEIA * K, 0))
function atualizarRecorte(grupo, camera) {
  camera.updateMatrixWorld()
  _inv.copy(grupo.matrixWorld).invert()
  _cam.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_inv)
  _dentro.copy(_cam).multiplyScalar(-1)
  for (let i = 0; i < 4; i++) {
    _a.copy(CANTOS[i]); _b.copy(CANTOS[(i + 1) % 4])
    const pl = planos[i].setFromCoplanarPoints(_cam, _a, _b)
    if (pl.distanceToPoint(_dentro) < 0) pl.negate()
    pl.applyMatrix4(grupo.matrixWorld)
  }
}

// coloca a camada: (x, y) e giro já com a animação, em unidades de altura 20; aplica a profundidade
function colocar(nome, x, y, giro = 0, ex = 1, ey = 1) {
  const m = malhas[nome], [, , w, h] = CAMADAS[nome], d = PROF[nome], s = (L + d) / L
  m.position.set(x * s * K, y * s * K, -d * K)
  m.scale.set(w * ex * s * K, h * ey * s * K, 1)
  m.rotation.z = giro * Math.PI / 180
}

function girarEmVolta(px, py, x, y, graus) {
  const r = graus * Math.PI / 180, c = Math.cos(r), s = Math.sin(r)
  return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]
}

const OLHOS_TESTE = new URLSearchParams(location.search).has('olhos')

iniciarXR({
  alvo: './alvo8w/', nome: 'catarina', arte: { recorteLarg: 0.75, altura: 1 },
  estabilizarVideo: true,
  montar(grupo) {
    const oclusor = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true })
    const G = 300
    ;[[0, MEIA + G / 2, 2 * MEIA + 2 * G, G], [0, -MEIA - G / 2, 2 * MEIA + 2 * G, G],
      [-MEIA - G / 2, 0, G, 2 * MEIA], [MEIA + G / 2, 0, G, 2 * MEIA]].forEach(([x, y, w, h]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), oclusor)
      m.position.set(x * K, y * K, 0.02 * K)
      m.scale.set(w * K, h * K, 1)
      m.renderOrder = -10
      grupo.add(m)
    })
    // paredes da caixa: da borda da moldura até o fundo, abrindo no mesmo ângulo da visão de frente.
    // De frente ficam invisíveis; ao inclinar o celular aparecem e mostram a profundidade.
    const parede = new THREE.MeshBasicMaterial({ color: 0x1f1008, side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false, clippingPlanes: planos })
    const T = MEIA * (L + FUNDO) / L
    const f = [[-MEIA, MEIA], [MEIA, MEIA], [MEIA, -MEIA], [-MEIA, -MEIA]], tr = [[-T, T], [T, T], [T, -T], [-T, -T]]
    const pos = []
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const A = [...f[i], 0], B = [...f[j], 0], C = [...tr[j], -FUNDO], D = [...tr[i], -FUNDO]
      pos.push(...A, ...B, ...C, ...A, ...C, ...D)
    }
    const gp = new THREE.BufferGeometry()
    gp.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v) => v * K), 3))
    const paredes = new THREE.Mesh(gp, parede)
    paredes.renderOrder = 0
    grupo.add(paredes)
    ORDEM.forEach((nome, i) => {
      const arq = nome === 'fundo' ? 'fundo.jpg' : nome + '.webp'
      const m = plano(textura('./camadas/' + arq + '?v=2'), { clippingPlanes: planos })
      m.renderOrder = nome === 'fundo' ? -1 : 1 + i
      grupo.add(m)
      malhas[nome] = m
      const [x, y, , , a] = CAMADAS[nome]
      colocar(nome, x, y, a)
    })
    mostrarCabeca(0)
    malhas.olhos_fechados.visible = false
    if (new URLSearchParams(location.search).has('contorno')) {
      const pts = CANTOS.concat([CANTOS[0]]).map((v) => v.clone().setZ(0.01))
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x00ff00, depthTest: false, transparent: true }))
      l.renderOrder = 999
      grupo.add(l)
    }
  },
  aCadaQuadro(t, { grupo, camera }) {
    atualizarRecorte(grupo, camera)
    animar(t)
  },
})

function mostrarCabeca(i) {
  for (let k = 0; k < 5; k++) malhas['cabeca' + k].visible = k === i
}

// sequência da cabeça do pássaro: [cabeça, segundos]
const CABECAS = [[0, 2.6], [1, 0.7], [3, 0.7], [0, 2.2], [4, 0.6], [2, 0.6], [0, 1.8], [1, 0.5], [0, 1.2]]
const TOTAL_CABECAS = CABECAS.reduce((s, c) => s + c[1], 0)
const onda = (t, p, f = 0) => Math.sin((t / p + f) * Math.PI * 2)

function animar(t) {
  // piscar: fecha por 0,18 s a cada ~4 s (com uma piscada dupla de vez em quando)
  const ciclo = t % 8.3
  malhas.olhos_fechados.visible = OLHOS_TESTE || (ciclo > 3.6 && ciclo < 3.78) || (ciclo > 7.7 && ciclo < 7.86) || (ciclo > 8.05 && ciclo < 8.2)

  // cabeça do pássaro
  let r = t % TOTAL_CABECAS, idx = 0
  for (const [c, d] of CABECAS) { if (r < d) { idx = c; break } r -= d }
  mostrarCabeca(idx)

  // respiração do corpo (estica a partir da base) e olhos acompanham
  const resp = 0.012 * (0.5 + 0.5 * onda(t, 4.6))
  const [cx, cy, , , ca] = CAMADAS.corpo
  colocar('corpo', cx, BASE_CORPO + (cy - BASE_CORPO) * (1 + resp), ca, 1 + resp * 0.3, 1 + resp)
  const [ox, oy] = CAMADAS.olhos_fechados
  colocar('olhos_fechados', ox, BASE_CORPO + (oy - BASE_CORPO) * (1 + resp), 0)

  // ramo balança em volta da mão
  const g = 2.6 * onda(t, 5.2) + 0.8 * onda(t, 2.3, 0.3)
  const [rx, ry, , , ra] = CAMADAS.ramo
  const [nx, ny] = girarEmVolta(PIVO_RAMO[0], PIVO_RAMO[1], rx, ry, g)
  colocar('ramo', nx, ny, ra + g)

  // auréola gira devagar
  const [ax, ay, , , aa] = CAMADAS.aureola
  colocar('aureola', ax, ay, aa - t * 3)

  // pássaro sobe e desce de leve, com a cabeça junto
  const b = 0.12 * onda(t, 2.4)
  const [px, py, , , pa] = CAMADAS.passaro
  colocar('passaro', px, py + b, pa)
  const k = 'cabeca' + idx, [hx, hy] = CAMADAS[k]
  colocar(k, hx, hy + b, 0)
}
