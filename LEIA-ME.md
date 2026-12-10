# Teste do Camera Kit Web (lentes do Lens Studio no navegador)

Página que abre a câmera do celular e roda as lentes de um grupo do Camera Kit da
Snap, sem precisar do Snapchat. As lentes continuam sendo feitas no Lens Studio.

```
CAMERA_KIT_WEB/
  index.html        a página
  app.js            liga a câmera, busca as lentes e mostra a escolhida
  estilo.css        aparência
  config.js         <- você preenche: chave e grupo de lentes
  vendor/           SDK oficial da Snap (@snap/camera-kit 1.23.1), já embutido
```

Não precisa instalar nada nem "compilar": é só preencher o `config.js` e subir a
pasta inteira na hospedagem.

## 1. Criar o app do Camera Kit (portal da Snap)

1. Entre no portal **My Lenses** da Snap com a mesma conta do Lens Studio (a conta
   Snapchat precisa ter o e-mail verificado). Se o portal pedir, crie uma
   **Organização**.
2. Crie um **app do Camera Kit**.
3. Na página do app, copie:
   - o **Staging API Token** (chave de teste);
   - o **Demo Lens Group ID** (grupo com lentes de demonstração da Snap).
4. Clique em **Developer Portal** (canto de cima da página do app) → **Setup** →
   **Platform Identifiers**. Em **Stage** escolha **Staging**, em **Origin** digite o
   endereço do site onde a página vai ficar, só o começo, sem pasta e sem barra no
   fim (ex.: `https://www.seusite.com.br`), e clique em **Add Origin**.
   `http://localhost` funciona sem cadastrar.

A chave de teste é gratuita. Ela coloca uma marca d'água "Camera Kit Staging" na
tela e tem limite de uso menor. Para publicar sem marca d'água, a Snap precisa
aprovar o app (aí libera a chave de produção).

## 2. Primeiro teste: lentes de demonstração

Antes de enviar a sua lente, confira se a página funciona com o grupo de
demonstração:

1. No `config.js`, preencha `apiToken` com o Staging API Token e `lensGroupId` com
   o Demo Lens Group ID.
2. Suba a pasta na hospedagem (passo 4) e abra no celular.
3. Toque em **Abrir a câmera**. A primeira lente abre e as outras aparecem embaixo
   para escolher.

## 3. A sua lente (Carta mundo V2)

1. No Lens Studio, abra a lente e envie para o Camera Kit: ao publicar, escolha
   enviar para uma **Lens Folder** (pasta de lentes do Camera Kit) em vez do
   Snapchat. A opção **Save As Draft** é a mais rápida: só passa pela checagem
   automática.
2. No portal do Camera Kit, abra o **Lens Scheduler**, crie um **Lens Group** e
   coloque a lente nele.
3. Copie o ID do grupo para `lensGroupId` no `config.js`. Para abrir uma lente
   específica, preencha também `lensId` (ou use o endereço `.../?lente=ID`).

Lente nova pode demorar a aparecer no grupo (há relatos de até algumas horas, por
causa do cache da Snap).

## 4. Subir na hospedagem

- Envie a pasta inteira (`index.html`, `app.js`, `estilo.css`, `config.js` e a
  pasta `vendor`), por FTP ou pelo painel da hospedagem. Pode ficar numa subpasta,
  ex.: `https://www.seusite.com.br/ar/`.
- **Precisa ser https://**: sem isso o navegador não libera a câmera.
- O endereço do site precisa estar nas **Trusted Origins** do app (passo 1).
- O `config.js` é sempre lido sem cache. Se trocar o `app.js` ou o `estilo.css`,
  aumente o número do `?v=` no `index.html`; se o celular ainda mostrar a versão
  antiga, abra o endereço com algo novo no fim, ex.: `.../?r=2`.
- Se a hospedagem usa Content Security Policy (CSP), libere: `connect-src`
  `https://*.snapar.com`; `script-src` `https://cf-st.sc-cdn.net/ blob:
  'wasm-unsafe-eval'`. A maioria das hospedagens não usa CSP e não precisa mexer.

## 5. O que observar no teste

- **A carta é reconhecida?** A Snap avisa que o rastreamento de imagem é limitado no
  navegador. Teste com boa luz, a carta impressa inteira na tela, e mova o celular
  devagar.
- **Os toques funcionam?** Abrir a Terra, tocar nas etiquetas, abrir e fechar os
  cartões.
- **Desempenho:** a lente roda mais pesada no navegador que no Snapchat.
- Use o navegador padrão: **Safari** no iPhone e **Chrome** no Android.

## Endereços úteis

| Endereço | O que faz |
| --- | --- |
| `.../` | abre a primeira lente do grupo |
| `.../?lente=ID` | abre direto essa lente (bom para QR code em cada carta) |
| `.../?debug=1` | mostra na tela o registro do que aconteceu (para achar problemas) |

## Mensagens de erro

| Mensagem | O que fazer |
| --- | --- |
| Falta a chave / o ID do grupo | Preencha o `config.js` |
| A Snap recusou a chave | Confira o `apiToken` (Staging API Token do app) |
| Este endereço não está autorizado | Cadastre o endereço nas Trusted Origins |
| Grupo de lentes não encontrado | Confira o `lensGroupId` |
| O grupo não tem lentes ainda | Coloque a lente no grupo no Lens Scheduler e aguarde |
| Sem permissão para usar a câmera | Libere a câmera para o site nas configurações do navegador |
| Precisa ser aberta por https:// | Abra pelo endereço com https |

Com chave ou endereço recusados, o SDK da Snap tenta de novo algumas vezes antes de
desistir, então a mensagem pode levar uns 30 segundos para aparecer.

## Licença

O SDK em `vendor/` é da Snap e segue os Snap Developer Terms
(`vendor/camera-kit-LICENSE.md`), os mesmos aceitos ao criar o app do Camera Kit.
