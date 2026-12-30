// Botão de foto e vídeo da experiência, com prévia e compartilhamento.
//
// Seletor Foto | Vídeo. Em Vídeo, um toque começa e outro para, para a pessoa
// ficar com as mãos livres e interagir com a lente enquanto grava (até 30 s, sem
// som). Em Foto, segurar o botão também grava, até soltar.
// Tudo é feito no próprio aparelho: nada é enviado para servidor.
//
// Não depende do app.js: observa a página (canvas #ar, tela #inicio e o ?lente=
// que o app.js mantém no endereço).

// ---------- o que aparece na foto e no vídeo ----------

const MARCA = 'XR Santa Catarina' // nome provisório do programa
const ENDERECO = 'maleghs.github.io/xr-sc'
const OBRAS = {
  '568424af-bf7f-4f8f-8f8b-24b37b639341': 'A Terra por Dentro',
  '749fd068-40f1-40ec-885f-fbb5820755e5': 'Mapa Estrada Boa',
  'd89c6f67-7aea-4b3c-8a8e-43d0319caa4c': 'Marca SC',
  '15b88167-79e1-4df7-bfb2-190044e3bc50': 'À Espera D’Água, Willy Zumblick',
  '48b87209-66c7-4160-a2c0-d7949c299ec4': 'Santa Catarina de Alexandria, Vera Sabino',
  'ce086a64-fa98-43c7-954a-a11f4300c968': 'O Gato Preto',
}

// ---------- ajustes ----------

const DURACAO_MAXIMA = 30000
const DURACAO_MINIMA = 1000
const TEMPO_PARA_SEGURAR = 300 // a partir daqui o toque vira vídeo
const LADO_MENOR = 720 // o outro lado segue a proporção da tela
const QUADROS = 30
const TAXA = 6000000
const FORMATOS = [
  'video/mp4;codecs=avc1.42E01F',
  'video/mp4;codecs=avc1',
  'video/mp4',
  'video/webm;codecs=h264',
  'video/webm;codecs=vp8',
  'video/webm',
]

let ocupado = false // capturando ou preparando o arquivo

const canvasAR = document.getElementById('ar')
const telaInicial = document.getElementById('inicio')

const ehIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const formatoVideo = window.MediaRecorder && canvasAR.captureStream
  ? FORMATOS.find((f) => MediaRecorder.isTypeSupported(f))
  : undefined

// ---------- elementos ----------

const COMPRIMENTO = 2 * Math.PI * 36

const barra = document.createElement('div')
barra.className = 'captura'
barra.hidden = true
barra.innerHTML = `
  <p class="captura-dica" role="status"></p>
  <p class="captura-tempo" role="timer" hidden></p>
  <div class="captura-modos" role="group" aria-label="Modo de captura">
    <button type="button" data-modo="foto">Foto</button>
    <button type="button" data-modo="video">Vídeo</button>
  </div>
  <button type="button" class="captura-botao">
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <circle class="aro" cx="40" cy="40" r="36"/>
      <circle class="miolo" cx="40" cy="40" r="28"/>
      <circle class="tempo" cx="40" cy="40" r="36" transform="rotate(-90 40 40)"/>
    </svg>
  </button>`

const previa = document.createElement('section')
previa.className = 'previa'
previa.hidden = true
previa.setAttribute('role', 'dialog')
previa.setAttribute('aria-modal', 'true')
previa.setAttribute('aria-label', 'Prévia')
previa.innerHTML = `
  <div class="previa-midia"></div>
  <p class="previa-dica" role="status"></p>
  <div class="previa-botoes">
    <button type="button" data-acao="refazer">Refazer</button>
    <button type="button" data-acao="salvar">Salvar</button>
    <button type="button" data-acao="compartilhar" class="principal">Compartilhar</button>
  </div>`

document.body.append(barra, previa)

const botao = barra.querySelector('.captura-botao')
const dica = barra.querySelector('.captura-dica')
const relogio = barra.querySelector('.captura-tempo')
const modos = barra.querySelector('.captura-modos')
const anel = barra.querySelector('.tempo')
const midia = previa.querySelector('.previa-midia')
const dicaPrevia = previa.querySelector('.previa-dica')
const botaoRefazer = previa.querySelector('[data-acao=refazer]')
const botaoSalvar = previa.querySelector('[data-acao=salvar]')
const botaoCompartilhar = previa.querySelector('[data-acao=compartilhar]')

anel.style.strokeDasharray = COMPRIMENTO
anel.style.strokeDashoffset = COMPRIMENTO

function mostrarDica(texto) {
  dica.textContent = texto || ''
  dica.hidden = !texto
}

function mostrarTempo(ms) {
  const segundos = Math.min(Math.floor(ms / 1000), DURACAO_MAXIMA / 1000)
  const texto = '0:' + String(segundos).padStart(2, '0') + ' / 0:' + DURACAO_MAXIMA / 1000
  if (relogio.textContent !== texto) relogio.textContent = texto
}

let modo = 'foto'
function escolherModo(novo) {
  modo = novo
  modos.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === modo)))
  botao.dataset.modo = modo
  botao.setAttribute('aria-label', modo === 'foto' ? 'Tirar foto' : 'Gravar vídeo')
  mostrarDica(modo === 'foto' ? 'Toque para tirar a foto' : 'Toque para gravar e interaja à vontade')
}
// Com <body data-captura="video"> a página só grava vídeo, sem seletor. Aparelho
// que não grava vídeo continua com a foto, para o botão não ficar sem função.
const soVideo = document.body.dataset.captura === 'video' && !!formatoVideo
modos.hidden = !formatoVideo || soVideo
modos.addEventListener('click', (e) => {
  const escolhido = e.target.closest('button')
  if (escolhido && !ocupado) escolherModo(escolhido.dataset.modo)
})
escolherModo(soVideo ? 'video' : 'foto')

// O botão aparece quando a primeira lente abre (o app.js esconde a tela inicial)
function atualizarVisibilidade() {
  barra.hidden = !telaInicial.hidden
}
new MutationObserver(atualizarVisibilidade).observe(telaInicial, {attributes: true, attributeFilter: ['hidden']})
atualizarVisibilidade()

// ---------- imagem da lente ----------

// O canvas da lente é WebGL e pode estar vazio fora do momento em que a Snap
// desenha. Por isso a imagem é lida por um <video> ligado ao canvas.
async function abrirFonte() {
  if (!canvasAR.captureStream) return {imagem: canvasAR, fechar() {}}
  const video = document.createElement('video')
  video.className = 'captura-fonte'
  video.muted = true
  video.playsInline = true
  video.setAttribute('aria-hidden', 'true')
  const fluxo = canvasAR.captureStream(QUADROS)
  video.srcObject = fluxo
  document.body.append(video)
  const fechar = () => {
    fluxo.getTracks().forEach((t) => t.stop())
    video.srcObject = null
    video.remove()
  }
  try {
    await Promise.race([
      new Promise((resolver) => {
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(resolver)
        else video.addEventListener('timeupdate', resolver, {once: true})
        video.play().catch(() => {})
      }),
      new Promise((_, rejeitar) => setTimeout(() => rejeitar(new Error('A imagem da câmera não chegou.')), 3000)),
    ])
  } catch (erro) {
    fechar()
    throw erro
  }
  return {imagem: video, fechar}
}

// ---------- montagem do quadro ----------

function nomeDaObra() {
  const id = new URLSearchParams(location.search).get('lente')
  const doCarrossel = document.querySelector('.lentes button.atual span')
  return OBRAS[id] || (doCarrossel && doCarrossel.textContent) || ''
}

const FONTE_PADRAO = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'

function textoQueCabe(ctx, texto, tamanho, peso, largura, fonte = FONTE_PADRAO) {
  let t = tamanho
  do {
    ctx.font = `${peso} ${t}px ${fonte}`
    t -= 1
  } while (ctx.measureText(texto).width > largura && t > 14)
}

// Versão com a marca do GovSC: textos em cartela, como nos posts do manual.
// Usada quando a página tem <body data-marca="govsc">.
function criarAssinaturaGovSC(largura, altura) {
  const c = document.createElement('canvas')
  c.width = largura
  c.height = altura
  const ctx = c.getContext('2d')
  const margem = 56
  const util = largura - 2 * margem
  const base = altura > largura ? altura * 0.84 : altura - 48
  const linhas = [{texto: MARCA + ' · ' + ENDERECO, tamanho: 26, peso: 600, y: base + 4, contorno: 38}]
  const obra = nomeDaObra()
  if (obra) linhas.unshift({texto: obra, tamanho: 46, peso: 800, y: base - 48, contorno: 40})
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  // Primeiro todas as cartelas, depois os textos, para uma não cobrir a outra
  for (const passo of ['cartela', 'texto']) {
    for (const l of linhas) {
      textoQueCabe(ctx, l.texto, l.tamanho, l.peso, util, 'Montserrat, sans-serif')
      if (passo === 'cartela') {
        ctx.strokeStyle = '#006733'
        ctx.lineWidth = l.contorno
        ctx.strokeText(l.texto, margem, l.y)
      } else {
        ctx.fillStyle = '#fff'
        ctx.fillText(l.texto, margem, l.y)
      }
    }
  }
  return c
}

// Faixa com a obra, o programa e o endereço. Desenhada uma vez só por captura.
function criarAssinatura(largura, altura) {
  const c = document.createElement('canvas')
  c.width = largura
  c.height = altura
  const ctx = c.getContext('2d')
  const margem = 40
  // Nos Stories a parte de baixo fica sob os botões do Instagram
  const base = altura > largura ? altura * 0.84 : altura - 36
  // Sombra só atrás do texto, para não escurecer o resto da obra
  const topo = base - 170
  const pe = Math.min(base + 90, altura)
  const sombra = ctx.createLinearGradient(0, topo, 0, base + 90)
  sombra.addColorStop(0, 'rgba(0,0,0,0)')
  sombra.addColorStop(0.45, 'rgba(0,0,0,0.5)')
  sombra.addColorStop(0.7, 'rgba(0,0,0,0.5)')
  sombra.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = sombra
  ctx.fillRect(0, topo, largura, pe - topo)
  ctx.fillStyle = '#fff'
  ctx.textBaseline = 'alphabetic'
  const util = largura - 2 * margem
  const obra = nomeDaObra()
  if (obra) {
    textoQueCabe(ctx, obra, 40, 700, util)
    ctx.fillText(obra, margem, base - 40)
  }
  const linha = MARCA + '  ·  ' + ENDERECO
  textoQueCabe(ctx, linha, 26, 400, util)
  ctx.fillText(linha, margem, base)
  return c
}

function criarQuadro() {
  // Mesma proporção da tela: as lentes têm botões perto das bordas, e um corte
  // para 9:16 exato os tiraria do vídeo. Dimensões pares, exigência do H.264.
  const l = canvasAR.clientWidth
  const a = canvasAR.clientHeight
  const escala = LADO_MENOR / Math.min(l, a)
  const quadro = document.createElement('canvas')
  quadro.width = Math.round((l * escala) / 2) * 2
  quadro.height = Math.round((a * escala) / 2) * 2
  const ctx = quadro.getContext('2d', {alpha: false})
  const criar = document.body.dataset.marca === 'govsc' ? criarAssinaturaGovSC : criarAssinatura
  const assinatura = criar(quadro.width, quadro.height)
  const desenhar = (imagem) => {
    const l = imagem.videoWidth || imagem.width
    const a = imagem.videoHeight || imagem.height
    if (!l || !a) return
    // Cobre o quadro, como o object-fit: cover do canvas na tela
    const escala = Math.max(quadro.width / l, quadro.height / a)
    const w = l * escala
    const h = a * escala
    ctx.drawImage(imagem, (quadro.width - w) / 2, (quadro.height - h) / 2, w, h)
    ctx.drawImage(assinatura, 0, 0)
  }
  return {quadro, desenhar}
}

function nomeDoArquivo(extensao) {
  const obra = nomeDaObra().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return 'xr-sc' + (obra ? '-' + obra : '') + '.' + extensao
}

// ---------- foto ----------

async function tirarFoto() {
  const fonte = await abrirFonte()
  try {
    const {quadro, desenhar} = criarQuadro()
    desenhar(fonte.imagem)
    const blob = await new Promise((r) => quadro.toBlob(r, 'image/jpeg', 0.92))
    if (!blob) throw new Error('A foto não pôde ser criada.')
    return new File([blob], nomeDoArquivo('jpg'), {type: 'image/jpeg'})
  } finally {
    fonte.fechar()
  }
}

// ---------- vídeo ----------

// Grava até `parar` ser chamado ou até o limite de tempo.
async function gravarVideo(sinal) {
  const fonte = await abrirFonte()
  let animacao = 0
  let fluxo = null
  try {
    const {quadro, desenhar} = criarQuadro()
    desenhar(fonte.imagem)
    fluxo = quadro.captureStream(QUADROS)
    const gravador = new MediaRecorder(fluxo, {mimeType: formatoVideo, videoBitsPerSecond: TAXA})
    const partes = []
    gravador.addEventListener('dataavailable', (e) => {
      if (e.data && e.data.size) partes.push(e.data)
    })
    const fim = new Promise((resolver, rejeitar) => {
      gravador.addEventListener('stop', resolver, {once: true})
      gravador.addEventListener('error', (e) => rejeitar(e.error || new Error('A gravação falhou.')), {once: true})
    })
    gravador.start()
    const inicio = performance.now()
    const passo = () => {
      const tempo = performance.now() - inicio
      desenhar(fonte.imagem)
      mostrarTempo(tempo)
      anel.style.strokeDashoffset = COMPRIMENTO * (1 - Math.min(tempo / DURACAO_MAXIMA, 1))
      const acabou = tempo >= DURACAO_MAXIMA || (sinal.parar && tempo >= DURACAO_MINIMA) || document.hidden
      if (acabou) {
        if (gravador.state !== 'inactive') gravador.stop()
        return
      }
      animacao = requestAnimationFrame(passo)
    }
    // Com a página escondida o requestAnimationFrame para, então encerra aqui
    const aoEsconder = () => {
      if (document.hidden && gravador.state !== 'inactive') gravador.stop()
    }
    document.addEventListener('visibilitychange', aoEsconder)
    animacao = requestAnimationFrame(passo)
    try {
      await fim
    } finally {
      document.removeEventListener('visibilitychange', aoEsconder)
    }
    const bruto = new Blob(partes, {type: formatoVideo.split(';')[0]})
    if (!bruto.size) throw new Error('O vídeo saiu vazio.')
    return bruto
  } finally {
    cancelAnimationFrame(animacao)
    if (fluxo) fluxo.getTracks().forEach((t) => t.stop())
    fonte.fechar()
  }
}

// O navegador grava MP4 fragmentado (sem duração) ou WebM. O WhatsApp e o
// Instagram esperam um MP4 comum em H.264, então o arquivo é refeito aqui.
// Se já for H.264, só troca a embalagem, sem recomprimir.
async function prepararVideo(bruto) {
  try {
    const mb = await import('../vendor/mediabunny/mediabunny-1.66.8.js')
    const entrada = new mb.Input({source: new mb.BlobSource(bruto), formats: [mb.MP4, mb.QTFF, mb.WEBM]})
    const saida = new mb.Output({format: new mb.Mp4OutputFormat({fastStart: 'in-memory'}), target: new mb.BufferTarget()})
    const conversao = await mb.Conversion.init({
      input: entrada,
      output: saida,
      video: {codec: 'avc', bitrate: TAXA},
      showWarnings: false,
    })
    if (!conversao.isValid) throw new Error('Este aparelho não converte para H.264.')
    await conversao.execute()
    return new File([saida.target.buffer], nomeDoArquivo('mp4'), {type: 'video/mp4'})
  } catch (erro) {
    console.warn('[captura] vídeo mantido no formato original:', erro)
    const extensao = bruto.type.includes('mp4') ? 'mp4' : 'webm'
    return new File([bruto], nomeDoArquivo(extensao), {type: bruto.type})
  }
}

// ---------- prévia ----------

let arquivo = null
let enderecoArquivo = ''

function podeCompartilhar(f) {
  try {
    return !!(navigator.share && navigator.canShare && navigator.canShare({files: [f]}))
  } catch (erro) {
    return false
  }
}

function abrirPrevia(f) {
  arquivo = f
  enderecoArquivo = URL.createObjectURL(f)
  const ehVideo = f.type.startsWith('video/')
  const el = document.createElement(ehVideo ? 'video' : 'img')
  if (ehVideo) {
    el.muted = true
    el.loop = true
    el.autoplay = true
    el.playsInline = true
  } else {
    el.alt = 'Foto da experiência'
  }
  el.src = enderecoArquivo
  midia.replaceChildren(el)

  const compartilha = podeCompartilhar(f)
  const tipo = ehVideo ? 'vídeo' : 'imagem'
  botaoCompartilhar.hidden = !compartilha
  // No iPhone, baixar pelo navegador manda para Arquivos, e não para Fotos.
  // O menu de compartilhar tem a opção que salva em Fotos.
  botaoSalvar.hidden = compartilha && ehIOS
  botaoSalvar.classList.toggle('principal', !compartilha)
  if (f.type === 'video/webm') {
    dicaPrevia.textContent = 'Este aparelho gravou em WebM, que o WhatsApp e o Instagram podem recusar. A foto funciona nos dois.'
  } else if (compartilha && ehIOS) {
    dicaPrevia.textContent = `Para guardar em Fotos, toque em Compartilhar e escolha Salvar ${ehVideo ? 'Vídeo' : 'Imagem'}.`
  } else if (!compartilha) {
    dicaPrevia.textContent = ehVideo
      ? 'Salve o vídeo e publique pela galeria do celular.'
      : 'Salve a imagem, ou segure o dedo sobre ela, e publique pela galeria do celular.'
  } else {
    dicaPrevia.textContent = ''
  }
  previa.setAttribute('aria-label', 'Prévia: ' + tipo)
  previa.hidden = false
  ;(compartilha ? botaoCompartilhar : botaoSalvar).focus({preventScroll: true})
}

function fecharPrevia() {
  previa.hidden = true
  midia.replaceChildren()
  URL.revokeObjectURL(enderecoArquivo)
  arquivo = null
  botao.focus({preventScroll: true})
}

async function compartilhar() {
  if (!arquivo) return
  botaoCompartilhar.disabled = true
  try {
    // Só o arquivo: com texto junto, alguns aplicativos descartam um dos dois.
    // O endereço do site já vai escrito na imagem.
    await navigator.share({files: [arquivo]})
  } catch (erro) {
    if (erro && erro.name === 'AbortError') return // a pessoa fechou o menu
    botaoSalvar.hidden = false
    dicaPrevia.textContent = 'O menu de compartilhar não abriu. Salve o arquivo e publique pela galeria.'
  } finally {
    botaoCompartilhar.disabled = false
  }
}

function salvar() {
  if (!arquivo) return
  const a = document.createElement('a')
  a.href = enderecoArquivo
  a.download = arquivo.name
  document.body.append(a)
  a.click()
  a.remove()
}

botaoRefazer.addEventListener('click', fecharPrevia)
botaoSalvar.addEventListener('click', salvar)
botaoCompartilhar.addEventListener('click', compartilhar)
previa.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') fecharPrevia()
})

// ---------- botão ----------

let espera = 0
let gravacao = null // {parar, segurando} enquanto grava

function sairDaGravacao() {
  document.body.classList.remove('gravando')
  relogio.hidden = true
  botao.setAttribute('aria-label', modo === 'foto' ? 'Tirar foto' : 'Gravar vídeo')
}

async function capturar(tarefa) {
  if (ocupado) return
  ocupado = true
  let falhou = false
  try {
    abrirPrevia(await tarefa())
  } catch (erro) {
    falhou = true
    console.error('[captura]', erro)
  } finally {
    sairDaGravacao()
    anel.style.strokeDashoffset = COMPRIMENTO
    gravacao = null
    botao.disabled = false
    ocupado = false
    mostrarDica(falhou ? 'Não deu certo. Tente de novo.' : '')
  }
}

function foto() {
  capturar(() => {
    botao.disabled = true
    mostrarDica('')
    return tirarFoto()
  })
}

function video(segurando) {
  capturar(async () => {
    const sinal = {parar: false, segurando}
    gravacao = sinal
    document.body.classList.add('gravando')
    botao.setAttribute('aria-label', 'Parar a gravação')
    mostrarDica(segurando ? 'Solte para terminar' : '')
    mostrarTempo(0)
    relogio.hidden = false
    const bruto = await gravarVideo(sinal)
    sairDaGravacao()
    botao.disabled = true
    mostrarDica('Preparando o vídeo…')
    return prepararVideo(bruto)
  })
}

function acionar() {
  if (gravacao) gravacao.parar = true
  else if (modo === 'video') video(false)
  else foto()
}

let pressionado = false // o toque atual começou no botão

botao.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || (ocupado && !gravacao)) return
  pressionado = true
  botao.setPointerCapture(e.pointerId)
  if (gravacao || modo !== 'foto' || !formatoVideo) return
  clearTimeout(espera)
  espera = setTimeout(() => video(true), TEMPO_PARA_SEGURAR)
})

function soltar(e) {
  if (!pressionado) return
  pressionado = false
  clearTimeout(espera)
  if (gravacao && gravacao.segurando) gravacao.parar = true
  else if (e.type === 'pointerup') acionar()
}
botao.addEventListener('pointerup', soltar)
botao.addEventListener('pointercancel', soltar)

// Teclado e leitores de tela: clique sem ponteiro
botao.addEventListener('click', (e) => {
  if (e.detail === 0) acionar()
})
botao.addEventListener('contextmenu', (e) => e.preventDefault())
