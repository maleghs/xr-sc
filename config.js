// Configuração do teste do Camera Kit Web.
// Preencha com os dados do portal da Snap (passo a passo no LEIA-ME.md).
//
// A chave abaixo fica visível para quem abrir a página: é assim que o Camera Kit
// Web funciona. Ela só é aceita nos endereços cadastrados em "Trusted Origins".

export const CONFIG = {
  // Chave de produção (app Caju aprovado). Snap Kit Portal → Caju → Camera Kit → "Production API Token".
  apiToken: 'eyJhbGciOiJIUzI1NiIsImtpZCI6IkNhbnZhc1MyU0hNQUNQcm9kIiwidHlwIjoiSldUIn0.eyJhdWQiOiJjYW52YXMtY2FudmFzYXBpIiwiaXNzIjoiY2FudmFzLXMyc3Rva2VuIiwibmJmIjoxNzU2ODk5Njc1LCJzdWIiOiI4ZjU3N2ZmYy0yZjcwLTRkZDYtYWM3YS1iOTFmNGVlNTg0YTN-UFJPRFVDVElPTn42MzA3ZGM5Yy1iNjM4LTQ3OGItOTYxNi0wZTc4YzMxOTYxOWEifQ.PI029lSDPeC1upcWlorZMK7KaayvFUouBcSzJ7cPngU',

  // Chave de teste (Staging), usada só com ?staging no endereço.
  apiTokenStaging: 'eyJhbGciOiJIUzI1NiIsImtpZCI6IkNhbnZhc1MyU0hNQUNQcm9kIiwidHlwIjoiSldUIn0.eyJhdWQiOiJjYW52YXMtY2FudmFzYXBpIiwiaXNzIjoiY2FudmFzLXMyc3Rva2VuIiwibmJmIjoxNzk2NzQwNjgzLCJzdWIiOiJkMTRmZWQ4Zi1kOGRkLTRiYTgtOTY4OC0yZDkyMzlmZWRkZGN-U1RBR0lOR34wNjlhNWI0OS00NjQ0LTQzMTYtOGIzNC1jZTc1MzBjMGVhZjgifQ.9Gk-JqLNJ3gawZ2eAXwUogW8hl4RvaiCUpt0GymU2GY',

  // ID do grupo de lentes: portal do Camera Kit → Lens Scheduler → seu grupo.
  // Grupo "XR_GOVSC" (Lens Scheduler), com as 5 lentes da apresentação. Antigo: TESTE 79b83b9b-07b5-4f40-b82f-11581c74615a
  // Grupo de demonstração da Snap, para comparar: 5c57ff5f-26ad-48cc-8086-fb10d8b9e6a4
  lensGroupId: 'bd54bbef-be43-42e7-ae1a-731797aeef05',

  // Opcional: ID de uma lente para abrir direto.
  // Vazio = abre a primeira lente do grupo e mostra as outras embaixo para escolher.
  // Também dá para escolher pelo endereço: https://seu-site/pasta/?lente=ID_DA_LENTE
  lensId: '',

  // IDs antigos que estão em QR codes já impressos → lente atual do grupo.
  // Assim o QR continua o mesmo e abre a versão nova da lente.
  substituirLentes: {
    // QR 1 abre direto 'A Terra por Dentro' (568424af…), que bate com o alvo impresso.
  },

  // Ordem do carrossel: prioridade do grupo de 1 a 6.
  // Lentes do grupo que não estão aqui aparecem no fim.
  ordemLentes: [
    '568424af-bf7f-4f8f-8f8b-24b37b639341', // A Terra por Dentro
    '749fd068-40f1-40ec-885f-fbb5820755e5', // SIE Estrada Boa
    'd89c6f67-7aea-4b3c-8a8e-43d0319caa4c', // SC TURISMO
    '15b88167-79e1-4df7-bfb2-190044e3bc50', // Zumblick II
    '48b87209-66c7-4160-a2c0-d7949c299ec4', // Santa Catarina
    'ce086a64-fa98-43c7-954a-a11f4300c968', // Quadro Gato v1
  ],

  // Nome que aparece na tela inicial.
  titulo: 'XR Santa Catarina',
}
