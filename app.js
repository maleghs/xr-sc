// Página de teste do Camera Kit Web: abre a câmera e roda as lentes de um
// grupo do Camera Kit (feitas no Lens Studio).
//
// Endereço:
//   .../                     primeira lente do grupo (as outras aparecem embaixo)
//   .../?lente=ID            abre direto essa lente
//   .../?debug=1             mostra o registro de erros na tela

import { bootstrapCameraKit, createMediaStreamSource, Transform2D } from './vendor/camera-kit-1.23.1.js'
// config.js sempre atualizado (sem cache), para valer na hora depois de editar
const { CONFIG } = await import('./config.js?t=' + Date.now())

const parametros = new URLSearchParams(location.search)
const DEBUG = parametros.has('debug')
const LENTE_PEDIDA = parametros.get('lente') || CONFIG.lensId || ''
const LENTE_INICIAL = (CONFIG.substituirLentes || {})[LENTE_PEDIDA] || LENTE_PEDIDA
const GRUPO = parametros.get('grupo') || CONFIG.lensGroupId || ''
const LIMITE_RESOLUCAO = 1280 // maior lado da imagem renderizada, em pixels

const $ = (id) => document.getElementById(id)
const canvas = $('ar')
const telaInicial = $('inicio')
const botao = $('comecar')
const status = $('status')
const carrossel = $('lentes')
const aviso = $('aviso')
const registro = $('registro')

let cameraKit = null
let sessao = null
let fonte = null
let fluxo = null
let cameraAtual = null
let lentes = []
let lenteAtual = null
let ocupado = false

// ---------- mensagens ----------

function anotar(...partes) {
  if (!DEBUG) return
  registro.hidden = false
  registro.textContent += partes.map(String).join(' ') + '\n'
  registro.scrollTop = registro.scrollHeight
}

function descrever(erro) {
  if (!erro) return ''
  const nome = erro.name || 'Erro'
  const texto = erro.message || String(erro)
  const causa = erro.cause ? ' (' + descrever(erro.cause) + ')' : ''
  return nome + ': ' + texto + causa
}

function mostrarAviso(texto, erro) {
  aviso.querySelector('.texto').textContent = texto
  aviso.querySelector('.detalhe').textContent = erro ? descrever(erro) : ''
  aviso.hidden = false
  if (erro) anotar('[aviso]', texto, descrever(erro))
}

function mostrarStatus(texto) {
  status.textContent = texto || ''
  status.hidden = !texto
}

$('aviso-fechar').addEventListener('click', () => {
  aviso.hidden = true
})
$('aviso-recarregar').addEventListener('click', () => location.reload())

if (DEBUG) {
  window.addEventListener('error', (e) => anotar('[erro]', e.message))
  window.addEventListener('unhandledrejection', (e) => anotar('[promessa]', descrever(e.reason)))
}

// ---------- ambiente ----------

function problemaDoAmbiente() {
  if (!window.isSecureContext) {
    return 'Esta página precisa ser aberta por um endereço https:// (a câmera não funciona em http://).'
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return 'Este navegador não dá acesso à câmera. No iPhone use o Safari; no Android, o Chrome.'
  }
  if (!CONFIG.apiToken) return 'Falta a chave do Camera Kit (apiToken) no arquivo config.js.'
  if (!GRUPO) return 'Falta o ID do grupo de lentes (lensGroupId) no arquivo config.js.'
  return null
}

// ---------- câmera ----------

function cameraDaLente(lente) {
  // Todas as lentes do projeto usam a câmera traseira (marcador ou céu).
  // As lentes vêm marcadas como "frontal" do Lens Studio, por isso a
  // preferência da lente é ignorada. Para forçar a frontal: ?camera=frontal
  return parametros.get('camera') === 'frontal' ? 'user' : 'environment'
}

async function abrirCamera(tipo) {
  if (cameraAtual === tipo && fluxo) return
  if (fluxo) fluxo.getTracks().forEach((t) => t.stop())
  fluxo = null
  try {
    fluxo = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {facingMode: {ideal: tipo}, width: {ideal: 1280}, height: {ideal: 720}},
    })
  } catch (erro) {
    if (erro && erro.name === 'NotAllowedError') {
      throw Object.assign(new Error('Sem permissão para usar a câmera. Libere a câmera para este site nas configurações do navegador e recarregue.'), {name: 'Câmera bloqueada'})
    }
    if (erro && (erro.name === 'NotFoundError' || erro.name === 'OverconstrainedError')) {
      throw Object.assign(new Error('Nenhuma câmera encontrada neste aparelho.'), {name: 'Sem câmera'})
    }
    throw erro
  }
  const trilha = fluxo.getVideoTracks()[0]
  const ajustes = trilha && trilha.getSettings ? trilha.getSettings() : {}
  anotar('[câmera]', tipo, (ajustes.width || '?') + 'x' + (ajustes.height || '?'), ajustes.facingMode || '')

  fonte = createMediaStreamSource(fluxo, {cameraType: tipo})
  await sessao.setSource(fonte)
  if (tipo === 'user') await fonte.setTransform(Transform2D.MirrorX)
  cameraAtual = tipo
}

// Renderiza na proporção da tela, para nada da lente ficar cortado
async function ajustarTamanho() {
  if (!fonte) return
  const escala = Math.min(window.devicePixelRatio || 1, 2)
  let largura = window.innerWidth * escala
  let altura = window.innerHeight * escala
  const maior = Math.max(largura, altura)
  if (maior > LIMITE_RESOLUCAO) {
    largura = (largura * LIMITE_RESOLUCAO) / maior
    altura = (altura * LIMITE_RESOLUCAO) / maior
  }
  try {
    await fonte.setRenderSize(Math.round(largura), Math.round(altura))
    anotar('[tamanho]', Math.round(largura) + 'x' + Math.round(altura))
  } catch (erro) {
    anotar('[tamanho] falhou', descrever(erro))
  }
}

let esperaTamanho = null
function aoRedimensionar() {
  clearTimeout(esperaTamanho)
  esperaTamanho = setTimeout(ajustarTamanho, 250)
}
window.addEventListener('resize', aoRedimensionar)
window.addEventListener('orientationchange', aoRedimensionar)

// ---------- lentes ----------

function enderecoComLente(id) {
  const p = new URLSearchParams(location.search)
  p.set('lente', id)
  return location.pathname + '?' + p.toString()
}

function montarCarrossel() {
  carrossel.textContent = ''
  if (lentes.length < 2) {
    carrossel.hidden = true
    return
  }
  lentes.forEach((lente) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.id = lente.id
    if (lente.iconUrl) {
      const img = document.createElement('img')
      img.src = lente.iconUrl
      img.alt = ''
      b.appendChild(img)
    } else {
      const vazio = document.createElement('div')
      vazio.className = 'sem-icone'
      b.appendChild(vazio)
    }
    const nome = document.createElement('span')
    nome.textContent = lente.name || 'Lente'
    b.appendChild(nome)
    b.addEventListener('click', () => aplicarLente(lente))
    carrossel.appendChild(b)
  })
  carrossel.hidden = false
}

function marcarNoCarrossel(lente) {
  carrossel.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('atual', b.dataset.id === lente.id)
  })
}

async function aplicarLente(lente) {
  if (!lente || ocupado || lente === lenteAtual) return
  ocupado = true
  aviso.hidden = true
  try {
    mostrarStatus('Carregando ' + (lente.name || 'a lente') + '…')
    await abrirCamera(cameraDaLente(lente))
    await sessao.applyLens(lente)
    lenteAtual = lente
    await sessao.play('live')
    await ajustarTamanho()
    marcarNoCarrossel(lente)
    history.replaceState(null, '', enderecoComLente(lente.id))
    telaInicial.hidden = true
    anotar('[lente]', lente.name, lente.id)
  } catch (erro) {
    const daCamera = erro && (erro.name === 'Câmera bloqueada' || erro.name === 'Sem câmera')
    if (daCamera) mostrarAviso(erro.message)
    else mostrarAviso('Não foi possível abrir a lente "' + (lente.name || lente.id) + '".', erro)
  } finally {
    mostrarStatus('')
    ocupado = false
  }
}

async function buscarLentes() {
  const resposta = await cameraKit.lensRepository.loadLensGroups([GRUPO])
  lentes = resposta.lenses || []
  ;(resposta.errors || []).forEach((erro) => anotar('[grupo]', descrever(erro)))

  // Lente pedida no endereço que não veio no grupo: tenta carregar sozinha
  if (LENTE_INICIAL && !lentes.some((l) => l.id === LENTE_INICIAL)) {
    try {
      lentes.unshift(await cameraKit.lensRepository.loadLens(LENTE_INICIAL, GRUPO))
    } catch (erro) {
      anotar('[lente]', LENTE_INICIAL, descrever(erro))
    }
  }
  const ordem = CONFIG.ordemLentes || []
  const pos = (l) => { const i = ordem.indexOf(l.id); return i < 0 ? ordem.length : i }
  lentes.sort((a, b) => pos(a) - pos(b))
  if (lentes.length === 0) {
    const erro = (resposta.errors || [])[0]
    throw Object.assign(
      new Error(erro ? descrever(erro) : 'O grupo não tem lentes (lente nova pode levar algumas horas para aparecer).'),
      {name: 'Grupo vazio'},
    )
  }
  anotar('[grupo]', lentes.length + ' lente(s):', lentes.map((l) => l.name + ' ' + l.id).join(', '))
}

// Os servidores da Snap respondem com códigos gRPC entre colchetes
function motivoDaBusca(erro) {
  const texto = descrever(erro)
  if (texto.includes('[16]')) {
    return 'A Snap recusou a chave. Confira o apiToken no config.js (use o "Staging API Token" do app).'
  }
  if (texto.includes('[7]')) {
    return 'Este endereço não está autorizado. Cadastre ' + location.origin + ' nas Trusted Origins do app no portal da Snap.'
  }
  if (texto.includes('[5]') || texto.includes('[3]')) {
    return 'Grupo de lentes não encontrado. Confira o lensGroupId no config.js.'
  }
  if (erro && erro.name === 'Grupo vazio') {
    return 'O grupo não tem lentes ainda. Lente nova pode levar algumas horas para aparecer.'
  }
  return 'Não foi possível buscar as lentes. Confira o apiToken, o lensGroupId e se ' + location.origin + ' está nas Trusted Origins.'
}

// ---------- início ----------

async function comecar() {
  const problema = problemaDoAmbiente()
  if (problema) {
    mostrarAviso(problema)
    return
  }
  botao.disabled = true
  aviso.hidden = true

  // Com chave ou endereço recusados o SDK tenta de novo várias vezes antes de
  // desistir (uns 30 s). Avisa o usuário enquanto isso.
  const lento = setTimeout(() => {
    if (!status.hidden) mostrarStatus('Ainda carregando… se não passar disso, confira a chave e as Trusted Origins')
  }, 12000)
  try {
    await iniciarCameraKit()
  } finally {
    clearTimeout(lento)
  }
  botao.disabled = false
}

async function iniciarCameraKit() {
  // Numa segunda tentativa reaproveita o que já foi carregado
  try {
    mostrarStatus('Carregando o motor de AR…')
    if (!cameraKit) {
      const chave = parametros.has('staging') && CONFIG.apiTokenStaging ? CONFIG.apiTokenStaging : CONFIG.apiToken
      cameraKit = await bootstrapCameraKit(DEBUG ? {apiToken: chave, logger: 'console'} : {apiToken: chave})
    }
    if (!sessao) {
      sessao = await cameraKit.createSession({liveRenderTarget: canvas})
      sessao.events.addEventListener('error', (evento) => {
        const erro = evento.detail && evento.detail.error
        const texto = erro && erro.name === 'LensExecutionError'
          ? 'A lente encontrou um erro e foi fechada pelo Camera Kit.'
          : 'Erro no Camera Kit.'
        lenteAtual = null
        mostrarAviso(texto, erro)
      })
    }
  } catch (erro) {
    mostrarStatus('')
    mostrarAviso('Não foi possível iniciar o Camera Kit. Confira a chave (apiToken) e se este endereço está nas Trusted Origins do app no portal da Snap.', erro)
    return
  }

  try {
    mostrarStatus('Buscando as lentes…')
    await buscarLentes()
  } catch (erro) {
    mostrarStatus('')
    mostrarAviso(motivoDaBusca(erro), erro)
    return
  }

  montarCarrossel()
  const primeira = lentes.find((l) => l.id === LENTE_INICIAL) || lentes[0]
  await aplicarLente(primeira)
}

document.title = CONFIG.titulo || document.title
$('titulo').textContent = CONFIG.titulo || 'Realidade aumentada'
botao.addEventListener('click', comecar)

const problemaInicial = problemaDoAmbiente()
if (problemaInicial) mostrarAviso(problemaInicial)
anotar('[página] Camera Kit Web 1.23.1, grupo', GRUPO || '(vazio)', 'lente', LENTE_INICIAL || '(primeira do grupo)')
