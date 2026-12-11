// Base comum das experiências WebAR por rastreamento de imagem (MindAR + three.js).
// Cada página chama iniciarXR({alvo, titulo, montar}) e recebe {THREE, ancora, larguraAlvo}.
import * as THREE from 'three'
import { MindARThree } from '../vendor/mindar/mindar-image-three.prod.js?v=2'

export { THREE }

const carregador = new THREE.TextureLoader()
export function textura(url) {
  const t = carregador.load(url)
  t.colorSpace = THREE.SRGBColorSpace
  t.generateMipmaps = false
  t.minFilter = THREE.LinearFilter
  return t
}

// Plano 1x1 com textura (o tamanho vem da escala, como no Lens Studio)
const geo = new THREE.PlaneGeometry(1, 1)
export function plano(tex, opcoes = {}) {
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, ...opcoes })
  return new THREE.Mesh(geo, m)
}

const parametros = new URLSearchParams(location.search)
function num(nome, padrao) { const v = parseFloat(parametros.get(nome)); return Number.isFinite(v) ? v : padrao }

function erro(texto) {
  const d = document.createElement('div')
  d.className = 'erro'
  d.textContent = texto
  document.body.appendChild(d)
}

export function iniciarXR({ alvo, montar, aCadaQuadro }) {
  const botao = document.getElementById('comecar')
  const inicio = document.getElementById('inicio')
  const dica = document.getElementById('dica')

  botao.addEventListener('click', async () => {
    if (!window.isSecureContext || !navigator.mediaDevices) {
      erro('Abra este endereço no Safari (iPhone) ou no Chrome (Android), por https.')
      return
    }
    botao.disabled = true
    botao.textContent = 'Abrindo a câmera…'
    try {
      const mindar = new MindARThree({
        container: document.getElementById('palco'),
        imageTargetSrc: alvo,
        uiLoading: 'no', uiScanning: 'no', uiError: 'no',
        // filtro do próprio MindAR leve; a suavização principal é feita abaixo, a cada quadro
        filterMinCF: num('cf', 0.001), filterBeta: num('beta', 5),
        warmupTolerance: 2, missTolerance: 10,
      })
      const { renderer, scene, camera } = mindar
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.localClippingEnabled = true
      const ancora = mindar.addAnchor(0)
      // O conteúdo fica num grupo próprio que segue a âncora com suavização
      const grupo = new THREE.Group()
      grupo.matrixAutoUpdate = false
      grupo.visible = false
      scene.add(grupo)
      const ctx = { THREE, grupo, camera, renderer }
      await montar(grupo, ctx)
      let visivel = false, primeiro = true
      ancora.onTargetFound = () => { visivel = true; primeiro = true; dica.hidden = true }
      ancora.onTargetLost = () => { visivel = false; grupo.visible = false; dica.hidden = false }

      const alvoP = new THREE.Vector3(), alvoQ = new THREE.Quaternion(), alvoS = new THREE.Vector3()
      const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3()
      const SUAVE = num('suave', 0.12)  // 0 = parado, 1 = sem suavização
      function seguir(dt) {
        ancora.group.matrix.decompose(alvoP, alvoQ, alvoS)
        if (primeiro) { P.copy(alvoP); Q.copy(alvoQ); S.copy(alvoS); primeiro = false }
        else {
          // quanto maior o movimento (relativo ao tamanho do quadro), mais rápido acompanha;
          // tremidas pequenas ficam quase paradas
          const k60 = dt * 60
          const mov = alvoP.distanceTo(P) / Math.max(S.x, 1e-6)
          const ang = Q.angleTo(alvoQ)
          const aP = 1 - Math.pow(1 - Math.min(1, SUAVE + mov * 1.5), k60)
          const aQ = 1 - Math.pow(1 - Math.min(1, SUAVE + ang * 1.2), k60)
          P.lerp(alvoP, aP); Q.slerp(alvoQ, aQ); S.lerp(alvoS, aP)
        }
        grupo.matrix.compose(P, Q, S)
        grupo.matrixWorldNeedsUpdate = true
        grupo.visible = true
      }

      await mindar.start()
      inicio.hidden = true
      dica.hidden = false
      const relogio = new THREE.Clock()
      let anterior = 0
      renderer.setAnimationLoop(() => {
        const t = relogio.getElapsedTime()
        const dt = Math.min(0.1, t - anterior); anterior = t
        if (visivel) {
          seguir(dt)
          grupo.updateMatrixWorld(true)
          if (aCadaQuadro) aCadaQuadro(t, ctx)
        }
        renderer.render(scene, camera)
      })
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) return
        // Volta do segundo plano: o vídeo às vezes pausa no iOS
        const v = document.querySelector('#palco video')
        if (v && v.paused) v.play().catch(() => {})
      })
    } catch (e) {
      console.error(e)
      botao.disabled = false
      botao.textContent = 'Tentar de novo'
      const nome = e && e.name
      if (nome === 'NotAllowedError') erro('Sem permissão para a câmera. Libere a câmera para este site nas configurações do navegador e recarregue.')
      else erro('Não foi possível abrir a câmera. ' + (e && e.message ? e.message : ''))
    }
  })
}
