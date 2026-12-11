// Base comum das experiências WebAR por rastreamento de imagem (MindAR + three.js).
// Cada página chama iniciarXR({alvo, titulo, montar}) e recebe {THREE, ancora, larguraAlvo}.
import * as THREE from 'three'
import { MindARThree } from '../vendor/mindar/mindar-image-three.prod.js'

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
        filterMinCF: 0.0001, filterBeta: 0.001,
        warmupTolerance: 3, missTolerance: 8,
      })
      const { renderer, scene, camera } = mindar
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      const ancora = mindar.addAnchor(0)
      ancora.group.visible = false
      await montar(ancora.group)
      let visivel = false
      ancora.onTargetFound = () => { visivel = true; dica.hidden = true }
      ancora.onTargetLost = () => { visivel = false; dica.hidden = false }

      await mindar.start()
      inicio.hidden = true
      dica.hidden = false
      const relogio = new THREE.Clock()
      renderer.setAnimationLoop(() => {
        const t = relogio.getElapsedTime()
        if (visivel && aCadaQuadro) aCadaQuadro(t)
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
