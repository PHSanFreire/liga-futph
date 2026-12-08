// Service worker mínimo: serve só para o app ser instalável e abrir o casco sem rede.
// Network-first para tudo. NUNCA guarda Supabase nem rotas /rest, /auth e /rpc.
const CACHE = 'futph-shell-v1'
const CASCO = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/favicon-32.png',
  '/icons/favicon-48.png',
]
const ROTAS_DE_DADOS = ['/rest', '/auth', '/rpc']

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(CASCO))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

function deveIgnorar(requisicao) {
  if (requisicao.method !== 'GET') return true
  const url = new URL(requisicao.url)
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) return true
  if (url.origin !== self.location.origin) return true
  return ROTAS_DE_DADOS.some((rota) => url.pathname === rota || url.pathname.startsWith(`${rota}/`))
}

self.addEventListener('fetch', (evento) => {
  const requisicao = evento.request
  // Sem respondWith: o navegador cuida sozinho, sem passar pelo cache
  if (deveIgnorar(requisicao)) return

  evento.respondWith(
    fetch(requisicao)
      .then((resposta) => {
        if (resposta.ok && resposta.type === 'basic') {
          const copia = resposta.clone()
          caches.open(CACHE).then((cache) => cache.put(requisicao, copia))
        }
        return resposta
      })
      .catch(async () => {
        const guardada = await caches.match(requisicao)
        if (guardada) return guardada
        // Sem rede numa navegação: abre o casco, e o app mostra o erro de conexão
        if (requisicao.mode === 'navigate') return (await caches.match('/index.html')) ?? Response.error()
        return Response.error()
      }),
  )
})
