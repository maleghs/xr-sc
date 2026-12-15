// Configuração do teste do Camera Kit Web.
// Preencha com os dados do portal da Snap (passo a passo no LEIA-ME.md).
//
// A chave abaixo fica visível para quem abrir a página: é assim que o Camera Kit
// Web funciona. Ela só é aceita nos endereços cadastrados em "Trusted Origins".

export const CONFIG = {
  // Chave de teste: Snap Kit Portal → seu app → Camera Kit → "Staging API Token".
  apiToken: 'eyJhbGciOiJIUzI1NiIsImtpZCI6IkNhbnZhc1MyU0hNQUNQcm9kIiwidHlwIjoiSldUIn0.eyJhdWQiOiJjYW52YXMtY2FudmFzYXBpIiwiaXNzIjoiY2FudmFzLXMyc3Rva2VuIiwibmJmIjoxNzk2NzQwNjgzLCJzdWIiOiJkMTRmZWQ4Zi1kOGRkLTRiYTgtOTY4OC0yZDkyMzlmZWRkZGN-U1RBR0lOR34wNjlhNWI0OS00NjQ0LTQzMTYtOGIzNC1jZTc1MzBjMGVhZjgifQ.9Gk-JqLNJ3gawZ2eAXwUogW8hl4RvaiCUpt0GymU2GY',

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
    '568424af-bf7f-4f8f-8f8b-24b37b639341': '4ec3d69a-de4e-42c7-86e9-fc94c30edd2f', // QR 1: A Terra por Dentro → CARTA MUNDO
  },

  // Nome que aparece na tela inicial.
  titulo: 'XR Santa Catarina',
}
