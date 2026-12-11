// Base comum das experiências WebAR por rastreamento de imagem, com o motor do 8th Wall
// (engine binary, Niantic Spatial, uso gratuito com atribuição; ver vendor/8thwall/LICENSE).
// Cada página chama iniciarXR({alvo, arte, montar, aCadaQuadro}).
//   alvo: pasta com o JSON gerado pelo @8thwall/image-target-cli
//   arte: como o recorte rastreado se encaixa na arte inteira (1 = largura da arte, origem no centro)
//         {recorteLarg: fração da largura da arte que o recorte cobre, altura: altura/largura da arte}
import * as THREE from 'three'

export { THREE }

const parametros = new URLSearchParams(location.search)
function num(nome, padrao) { const v = parseFloat(parametros.get(nome)); return Number.isFinite(v) ? v : padrao }

const carregador = new THREE.TextureLoader()
export function textura(url) {
  const t = carregador.load(url)
  t.colorSpace = THREE.SRGBColorSpace
  t.generateMipmaps = false
  t.minFilter = THREE.LinearFilter
  return t
}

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

function esperarXR8() {
  return new Promise((ok) => (window.XR8 ? ok(window.XR8) : window.addEventListener('xrloaded', () => ok(window.XR8), { once: true })))
}

export function iniciarXR({ alvo, nome, arte, montar, aCadaQuadro }) {
  const botao = document.getElementById('comecar')
  const inicio = document.getElementById('inicio')
  const dica = document.getElementById('dica')
  const canvas = document.getElementById('camera')
  // o motor procura THREE no window
  window.THREE = { ...THREE }

  // A câmera do celular entrega imagem 4:3. Encher a tela alta do celular corta as laterais e
  // parece zoom; por isso a área da câmera fica em 3:4, centralizada, com faixas pretas.
  // ?tela=cheia volta a ocupar a tela toda.
  function ajustarCanvas() {
    const r = Math.min(window.devicePixelRatio || 1, 2)
    let w = window.innerWidth, h = window.innerHeight
    if (parametros.get('tela') !== 'cheia') {
      const prop = w < h ? 3 / 4 : 4 / 3
      if (w / h < prop) h = w / prop
      else w = h * prop
    }
    Object.assign(canvas.style, { right: 'auto', bottom: 'auto', width: w + 'px', height: h + 'px', left: (window.innerWidth - w) / 2 + 'px', top: (window.innerHeight - h) / 2 + 'px' })
    canvas.width = Math.round(w * r)
    canvas.height = Math.round(h * r)
  }

  botao.addEventListener('click', async () => {
    botao.disabled = true
    botao.textContent = 'Abrindo a câmera…'
    try {
      const [XR8, dados] = await Promise.all([esperarXR8(), fetch(alvo + nome + '.json?v=1').then((r) => r.json())])
      const pasta = new URL(alvo, location.href).href
      dados.imagePath = pasta + dados.resources.luminanceImage
      XR8.XrController.configure({ disableWorldTracking: true, imageTargetData: [dados] })

      // âncora = pose do recorte rastreado; arte = espaço da arte inteira (1 = largura)
      const ancora = new THREE.Group()
      ancora.visible = false
      const arteG = new THREE.Group()
      ancora.add(arteG)
      const grupo = new THREE.Group()   // o que a página monta, já suavizado
      grupo.matrixAutoUpdate = false
      grupo.visible = false
      const alvoM = new THREE.Matrix4()
      let visivel = false, primeiro = true, ctx = null

      const mostrar = ({ detail }) => {
        if (detail.name !== nome) return
        ancora.position.copy(detail.position)
        ancora.quaternion.copy(detail.rotation)
        ancora.scale.setScalar(detail.scale)
        // recorte: largura scaledWidth (unidades locais). O motor já desfaz o giro dos alvos girados,
        // então a largura reportada é sempre a do lado horizontal da arte.
        arteG.scale.setScalar(detail.scaledWidth / arte.recorteLarg)
        if (!visivel) { primeiro = true; dica.hidden = true }
        visivel = true
      }
      const esconder = ({ detail }) => {
        if (detail.name !== nome) return
        visivel = false
        grupo.visible = false
        dica.hidden = false
      }

      // suavização leve por cima do filtro do motor (?suave=1 desliga)
      const SUAVE = num('suave', 0.35)
      const aP = new THREE.Vector3(), aQ = new THREE.Quaternion(), aS = new THREE.Vector3()
      const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3()
      let anterior = performance.now()
      function seguir() {
        const agora = performance.now(), k60 = Math.min(6, (agora - anterior) / 16.7); anterior = agora
        ancora.updateMatrix(); arteG.updateMatrix()
        alvoM.multiplyMatrices(ancora.matrix, arteG.matrix).decompose(aP, aQ, aS)
        if (primeiro || SUAVE >= 1) { P.copy(aP); Q.copy(aQ); S.copy(aS); primeiro = false }
        else {
          const mov = aP.distanceTo(P) / Math.max(S.x, 1e-6), ang = Q.angleTo(aQ)
          const fP = 1 - Math.pow(1 - Math.min(1, SUAVE + mov * 2), k60)
          const fQ = 1 - Math.pow(1 - Math.min(1, SUAVE + ang * 2), k60)
          P.lerp(aP, fP); Q.slerp(aQ, fQ); S.lerp(aS, fP)
        }
        grupo.matrix.compose(P, Q, S)
        grupo.matrixWorldNeedsUpdate = true
        grupo.visible = true
      }

      ajustarCanvas()
      window.addEventListener('resize', () => setTimeout(ajustarCanvas, 200))

      XR8.addCameraPipelineModules([
        XR8.GlTextureRenderer.pipelineModule(),
        XR8.Threejs.pipelineModule(),
        XR8.XrController.pipelineModule(),
        {
          name: 'xr-sc',
          onStart: async () => {
            const { scene, camera, renderer } = XR8.Threejs.xrScene()
            renderer.outputColorSpace = THREE.SRGBColorSpace
            renderer.localClippingEnabled = true
            scene.add(grupo)
            ctx = { THREE, grupo, camera, renderer }
            await montar(grupo, ctx)
            if (parametros.has('contorno')) {
              grupo.traverse((o) => { if (o.material && o.material.map) { o.material.opacity = 0.35; o.material.transparent = true } })
              const a = (arte.altura || 1) / 2
              const pts = [[-0.5, a], [0.5, a], [0.5, -a], [-0.5, -a], [-0.5, a]].map(([x, y]) => new THREE.Vector3(x, y, 0.005))
              const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffff00, depthTest: false, transparent: true }))
              l.renderOrder = 1000
              grupo.add(l)
              const canto = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0x00ffff, depthTest: false, transparent: true }))
              canto.renderOrder = 1001
              canto.position.set(0.4, a - 0.1, 0.01)   // marca o canto superior direito da arte
              grupo.add(canto)
            }
            XR8.XrController.updateCameraProjectionMatrix({ origin: camera.position, facing: camera.quaternion })
            inicio.hidden = true
            dica.hidden = false
          },
          onUpdate: () => {
            if (!visivel || !ctx) return
            seguir()
            grupo.updateMatrixWorld(true)
            if (aCadaQuadro) aCadaQuadro(performance.now() / 1000, ctx)
          },
          onCameraStatusChange: ({ status }) => {
            if (status === 'failed') erro('Sem permissão para a câmera. Libere a câmera para este site nas configurações do navegador e recarregue.')
          },
          onException: (e) => { console.error(e); erro('Erro no motor de AR: ' + (e && e.message ? e.message : e)) },
          listeners: [
            { event: 'reality.imagefound', process: mostrar },
            { event: 'reality.imageupdated', process: mostrar },
            { event: 'reality.imagelost', process: esconder },
          ],
        },
      ])
      XR8.run({ canvas, allowedDevices: XR8.XrConfig.device().ANY, cameraConfig: { direction: XR8.XrConfig.camera().BACK } })
    } catch (e) {
      console.error(e)
      botao.disabled = false
      botao.textContent = 'Tentar de novo'
      erro('Não foi possível abrir a experiência. ' + (e && e.message ? e.message : ''))
    }
  })
}
