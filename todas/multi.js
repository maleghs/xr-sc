// Versão multi-obra de comum/xr8.js, usada só no link de teste /todas/.
// As cenas chamam iniciarXR() ao serem importadas; aqui isso apenas registra a obra.
import * as THREE from 'three'
export { THREE }

const parametros = new URLSearchParams(location.search)
let baseAtual = location.href           // pasta da obra cujos arquivos estão sendo carregados
const carregador = new THREE.TextureLoader()
export function textura(url) {
  const t = carregador.load(new URL(url, baseAtual).href)
  t.colorSpace = THREE.SRGBColorSpace
  t.generateMipmaps = false
  t.minFilter = THREE.LinearFilter
  return t
}
const geo = new THREE.PlaneGeometry(1, 1)
export function plano(tex, opcoes = {}) {
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, ...opcoes }))
}

const obras = []
let registrando = null
export function iniciarXR(cfg) { obras.push({ ...cfg, base: registrando }) }
export async function registrar(base, importar) { registrando = base; await importar(); registrando = null }

function erro(texto) {
  const d = document.createElement('div'); d.className = 'erro'; d.textContent = texto; document.body.appendChild(d)
}
function esperarXR8() {
  return new Promise((ok) => (window.XR8 ? ok(window.XR8) : window.addEventListener('xrloaded', () => ok(window.XR8), { once: true })))
}

export function iniciarMulti(lista) {
  const botao = document.getElementById('comecar')
  const inicio = document.getElementById('inicio')
  const dica = document.getElementById('dica')
  const canvas = document.getElementById('camera')
  const seletor = document.getElementById('seletor')
  window.THREE = { ...THREE }
  lista.forEach((info, i) => Object.assign(obras[i], { info }))

  function ajustarCanvas() {
    const r = Math.min(window.devicePixelRatio || 1, 2)
    const w = window.innerWidth, h = window.innerHeight
    Object.assign(canvas.style, { right: 'auto', bottom: 'auto', width: w + 'px', height: h + 'px', left: '0px', top: '0px' })
    canvas.width = Math.round(w * r); canvas.height = Math.round(h * r)
  }

  let ativa = obras[Math.max(0, Math.min(obras.length - 1, parseInt(parametros.get('obra') || document.body.dataset.obra || '0', 10) || 0))]
  let ctx = null, XR8 = null

  // estado de rastreamento de cada obra
  for (const o of obras) {
    o.ancora = new THREE.Group(); o.arteG = new THREE.Group(); o.ancora.add(o.arteG)
    o.grupo = new THREE.Group(); o.grupo.matrixAutoUpdate = false; o.grupo.visible = false
    o.alvoM = new THREE.Matrix4(); o.visivel = false; o.primeiro = true; o.montada = false
    o.aP = new THREE.Vector3(); o.aQ = new THREE.Quaternion(); o.aS = new THREE.Vector3()
    o.P = new THREE.Vector3(); o.Q = new THREE.Quaternion(); o.S = new THREE.Vector3(); o.ant = performance.now()
    const e = o.estabilizar || {}
    o.SUAVE = num('suave', e.suave ?? 0.35); o.GANHO = num('ganho', e.ganho ?? 2); o.ZONA = num('zona', e.zona ?? 0)
  }
  function num(n, p) { const v = parseFloat(parametros.get(n)); return Number.isFinite(v) ? v : p }

  // seletor no rodapé
  obras.forEach((o) => {
    const b = document.createElement('button'); b.type = 'button'
    b.innerHTML = `<img alt="" src="${o.info.mini}"><span>${o.info.titulo}</span>`
    b.addEventListener('click', () => escolher(o))
    o.botao = b; seletor.appendChild(b)
  })
  function marcar() { obras.forEach((o) => o.botao.classList.toggle('ativo', o === ativa)) }
  marcar()

  async function montarSeNecessario(o) {
    if (o.montada || !ctx) return
    o.montada = true
    ctx.scene.add(o.grupo)
    baseAtual = o.base
    try { await o.montar(o.grupo, { ...ctx, grupo: o.grupo }) } finally { baseAtual = location.href }
  }
  async function escolher(o) {
    if (o === ativa && o.montada) return
    for (const x of obras) { x.visivel = false; x.grupo.visible = false }
    ativa = o; marcar()
    dica.textContent = o.info.dica; dica.hidden = !ctx
    fx = null
    if (XR8 && o.dados && ctx) XR8.XrController.configure({ imageTargetData: [o.dados] })
    await montarSeNecessario(o)
  }

  function seguir(o) {
    const agora = performance.now(), k60 = Math.min(6, (agora - o.ant) / 16.7); o.ant = agora
    o.ancora.updateMatrix(); o.arteG.updateMatrix()
    o.alvoM.multiplyMatrices(o.ancora.matrix, o.arteG.matrix).decompose(o.aP, o.aQ, o.aS)
    if (o.primeiro || o.SUAVE >= 1) { o.P.copy(o.aP); o.Q.copy(o.aQ); o.S.copy(o.aS); o.primeiro = false }
    else {
      const mov = o.aP.distanceTo(o.P) / Math.max(o.S.x, 1e-6), ang = o.Q.angleTo(o.aQ)
      const fP = 1 - Math.pow(1 - Math.min(1, o.SUAVE + Math.max(0, mov - o.ZONA) * o.GANHO), k60)
      const fQ = 1 - Math.pow(1 - Math.min(1, o.SUAVE + Math.max(0, ang - o.ZONA) * o.GANHO), k60)
      o.P.lerp(o.aP, fP); o.Q.slerp(o.aQ, fQ); o.S.lerp(o.aS, fP)
    }
    o.grupo.matrix.compose(o.P, o.Q, o.S); o.grupo.matrixWorldNeedsUpdate = true; o.grupo.visible = true
  }

  // estabilidade do vídeo (mesma lógica de comum/xr8.js); ?estab=0 desliga
  const ZOOM = 1.08, FILTRO = 0.1
  const pT = new THREE.Vector3(), eixo = new THREE.Vector3()
  let fx = null, fy = 0, fa = 0, ox = 0, oy = 0, oa = 0, tAnt = performance.now()
  function estabilizarTela() {
    const o = ativa
    const ligado = parametros.has('estab') ? parametros.get('estab') !== '0' : !!o.estabilizarVideo
    if (!ligado) { canvas.style.transform = ''; return }
    const agora = performance.now(), k60 = Math.min(6, (agora - tAnt) / 16.7); tAnt = agora
    const W = canvas.clientWidth, H = canvas.clientHeight
    const lim = (ZOOM - 1) / 2 * Math.min(W, H) * 0.8
    if (o.visivel) {
      const cam = ctx.camera; cam.updateMatrixWorld()
      pT.copy(o.aP).project(cam)
      const px = pT.x * W / 2, py = -pT.y * H / 2
      eixo.set(o.aS.x * 0.5, 0, 0).applyQuaternion(o.aQ).add(o.aP).project(cam)
      const ang = Math.atan2(-eixo.y * H / 2 - py, eixo.x * W / 2 - px)
      if (fx === null) { fx = px; fy = py; fa = ang }
      let da = ang - fa; da = Math.atan2(Math.sin(da), Math.cos(da))
      const longe = Math.hypot(px - fx, py - fy) > lim * 1.5
      const f = 1 - Math.pow(1 - (longe ? 0.35 : FILTRO), k60)
      fx += (px - fx) * f; fy += (py - fy) * f; fa += da * f
      let dfa = fa - ang; dfa = Math.atan2(Math.sin(dfa), Math.cos(dfa))
      ox = Math.max(-lim, Math.min(lim, fx - px)); oy = Math.max(-lim, Math.min(lim, fy - py))
      oa = Math.max(-0.035, Math.min(0.035, dfa))
      canvas.style.transformOrigin = (W / 2 + px) + 'px ' + (H / 2 + py) + 'px'
    } else { fx = null; const d = Math.pow(0.9, k60); ox *= d; oy *= d; oa *= d }
    canvas.style.transform = `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px) rotate(${oa.toFixed(4)}rad) scale(${ZOOM})`
  }

  const mostrar = ({ detail }) => {
    const o = ativa
    if (detail.name !== o.nome) return
    o.ancora.position.copy(detail.position); o.ancora.quaternion.copy(detail.rotation); o.ancora.scale.setScalar(detail.scale)
    o.arteG.scale.setScalar(detail.scaledWidth / o.arte.recorteLarg)
    if (!o.visivel) { o.primeiro = true; dica.hidden = true }
    o.visivel = true
  }
  const esconder = ({ detail }) => {
    const o = ativa
    if (detail.name !== o.nome) return
    o.visivel = false; o.grupo.visible = false; dica.hidden = false
  }

  botao.disabled = false; botao.textContent = 'Abrir a câmera'
  botao.addEventListener('click', async () => {
    botao.disabled = true; botao.textContent = 'Abrindo a câmera…'
    try {
      XR8 = await esperarXR8()
      await Promise.all(obras.map(async (o) => {
        const pasta = new URL(o.alvo, o.base).href
        const dados = await fetch(pasta + o.nome + '.json?v=1').then((r) => r.json())
        dados.imagePath = pasta + dados.resources.luminanceImage
        o.dados = dados
      }))
      XR8.XrController.configure({ disableWorldTracking: true, imageTargetData: [ativa.dados] })
      ajustarCanvas()
      window.addEventListener('resize', () => setTimeout(ajustarCanvas, 200))
      XR8.addCameraPipelineModules([
        XR8.GlTextureRenderer.pipelineModule(), XR8.Threejs.pipelineModule(), XR8.XrController.pipelineModule(),
        {
          name: 'xr-sc-multi',
          onStart: async () => {
            const { scene, camera, renderer } = XR8.Threejs.xrScene()
            renderer.outputColorSpace = THREE.SRGBColorSpace
            renderer.localClippingEnabled = true
            ctx = { THREE, scene, camera, renderer }
            XR8.XrController.updateCameraProjectionMatrix({ origin: camera.position, facing: camera.quaternion })
            await montarSeNecessario(ativa)
            inicio.hidden = true; seletor.hidden = false
            dica.textContent = ativa.info.dica; dica.hidden = false
          },
          onUpdate: () => {
            if (!ctx) return
            estabilizarTela()
            const o = ativa
            if (!o.visivel || !o.montada) return
            seguir(o)
            o.grupo.updateMatrixWorld(true)
            if (o.aCadaQuadro) o.aCadaQuadro(performance.now() / 1000, { ...ctx, grupo: o.grupo })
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
      console.error(e); botao.disabled = false; botao.textContent = 'Tentar de novo'
      erro('Não foi possível abrir a experiência. ' + (e && e.message ? e.message : ''))
    }
  })
}
