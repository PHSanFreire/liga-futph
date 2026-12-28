import { ESCUDOS } from '../../lib/escudosProprios.js'
import { useCallback, useRef, useState } from 'react'
import Escudo from '../../components/Escudo.jsx'
import { Carregando, Erro, Vazio } from '../../components/Estado.jsx'
import SectionTitle from '../../components/ui/SectionTitle.jsx'
import { useOrigens } from '../../contexts/origens.js'
import { useToast } from '../../contexts/toast.js'
import { exigir } from '../../lib/dados.js'
import { traduzirErro } from '../../lib/erros.js'
import { supabase } from '../../lib/supabase.js'
import { useConsulta } from '../../lib/useConsulta.js'

const LADO = 256
const LIMITE = 40
const semAcento = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

const buscarClubesComEscudo = () =>
  supabase
    .from('clubes')
    .select('id, nome, escudo_url, escudo_proprio')
    .not('superliga_id', 'is', null)
    .order('nome')

// Reduz para caber em 256x256 sem distorcer, com fundo transparente
async function prepararImagem(arquivo) {
  const imagem = await createImageBitmap(arquivo)
  const escala = Math.min(LADO / imagem.width, LADO / imagem.height, 1)
  const tela = document.createElement('canvas')
  tela.width = Math.max(Math.round(imagem.width * escala), 1)
  tela.height = Math.max(Math.round(imagem.height * escala), 1)
  tela.getContext('2d').drawImage(imagem, 0, 0, tela.width, tela.height)
  return new Promise((ok, falhou) => tela.toBlob((b) => (b ? ok(b) : falhou(new Error('Não consegui ler essa imagem.'))), 'image/png'))
}

function Linha({ clube, aoSalvar }) {
  const avisar = useToast()
  const arquivo = useRef(null)
  const [link, setLink] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function salvar(obterUrl, mensagem) {
    if (ocupado) return
    setOcupado(true)
    try {
      const url = await obterUrl()
      exigir(await supabase.rpc('admin_definir_escudo', { p_clube: clube.id, p_url: url }))
      setLink('')
      await aoSalvar()
      avisar(mensagem)
    } catch (e) {
      avisar(traduzirErro(e), 'erro')
    } finally {
      setOcupado(false)
    }
  }

  async function enviar(e) {
    const escolhido = e.target.files?.[0]
    e.target.value = ''
    if (!escolhido) return
    salvar(async () => {
      const imagem = await prepararImagem(escolhido)
      const caminho = `${clube.id}-${Date.now()}.png`
      exigir(await supabase.storage.from('escudos').upload(caminho, imagem, { contentType: 'image/png', cacheControl: '31536000' }))
      return supabase.storage.from('escudos').getPublicUrl(caminho).data.publicUrl
    }, `Escudo de ${clube.nome} trocado!`)
  }

  const atual = clube.escudo_proprio ?? clube.escudo_url
  const botao = 'min-h-11 rounded-lg border border-slate-700 px-3 text-sm font-medium disabled:opacity-40'
  return (
    <li className="p-3">
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-slate-800">
          {atual || ESCUDOS.has(clube.id) ? <Escudo id={clube.id} url={atual} className="size-10" /> : <span className="text-xs text-slate-500">sem</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{clube.nome}</span>
          <span className="block text-xs text-slate-500">
            {clube.escudo_proprio ? 'Escudo seu' : clube.escudo_url ? 'Link padrão' : ESCUDOS.has(clube.id) ? 'Desenho da liga' : 'Sem escudo'}
          </span>
        </span>
        <input ref={arquivo} type="file" accept="image/*" onChange={enviar} className="hidden" aria-label={`Imagem do escudo de ${clube.nome}`} />
        <button type="button" disabled={ocupado} onClick={() => arquivo.current?.click()} className={botao}>
          {ocupado ? 'Aguarde…' : 'Enviar imagem'}
        </button>
      </div>
      <div className="mt-2 flex gap-2">
        <input
          type="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="ou cole o link da imagem"
          aria-label={`Link do escudo de ${clube.nome}`}
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base outline-none focus:border-emerald-400"
        />
        <button type="button" disabled={ocupado || !link.trim()} onClick={() => salvar(async () => link.trim(), `Escudo de ${clube.nome} trocado!`)} className={botao}>
          Usar link
        </button>
      </div>
      {clube.escudo_proprio && (
        <button type="button" disabled={ocupado} onClick={() => salvar(async () => null, 'Voltou para o escudo padrão.')} className="mt-1 min-h-11 text-xs text-slate-400 underline">
          Tirar o meu e voltar ao padrão
        </button>
      )}
    </li>
  )
}

// Admin: escudo de cada clube. O link padrão já vem do banco; aqui dá para trocar por imagem ou link próprio.
export default function Escudos() {
  const { atualizarEscudos } = useOrigens()
  const { dados, erro, carregando, recarregar } = useConsulta(buscarClubesComEscudo, { manter: true })
  const [texto, setTexto] = useState('')
  const [soFaltando, setSoFaltando] = useState(false)
  const aoSalvar = useCallback(() => Promise.all([recarregar(), atualizarEscudos()]), [recarregar, atualizarEscudos])

  if (carregando && !dados) return <Carregando />
  if (erro && !dados) return <Erro erro={erro} aoTentar={recarregar} />

  const faltam = dados.filter((c) => !c.escudo_url && !c.escudo_proprio && !ESCUDOS.has(c.id))
  const termo = semAcento(texto.trim())
  const lista = (soFaltando ? faltam : dados).filter((c) => semAcento(c.nome).includes(termo))

  return (
    <>
      <SectionTitle>Escudos</SectionTitle>
      <p className="mb-2 text-xs text-slate-500">
        {dados.length - faltam.length} de {dados.length} clubes com escudo. A imagem enviada é reduzida sozinha para o tamanho certo.
      </p>
      <input
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Buscar clube"
        aria-label="Buscar clube"
        className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
      />
      <label className="mb-3 flex min-h-11 items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" checked={soFaltando} onChange={(e) => setSoFaltando(e.target.checked)} className="size-5 accent-emerald-500" />
        Só os que estão sem escudo ({faltam.length})
      </label>
      {lista.length === 0 ? (
        <Vazio>Nenhum clube encontrado.</Vazio>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {lista.slice(0, LIMITE).map((c) => (
            <Linha key={c.id} clube={c} aoSalvar={aoSalvar} />
          ))}
        </ul>
      )}
      {lista.length > LIMITE && <p className="mt-2 text-center text-xs text-slate-500">Mostrando {LIMITE} de {lista.length}. Use a busca para achar os outros.</p>}
    </>
  )
}
