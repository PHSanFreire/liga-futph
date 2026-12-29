// As funções do banco já respondem em português; aqui traduzimos os erros genéricos
export function traduzirErro(erro) {
  const mensagem = erro?.message ?? 'Erro desconhecido.'
  if (/permission denied/i.test(mensagem)) return 'Sem permissão no banco para esta informação.'
  if (/failed to fetch|networkerror|load failed/i.test(mensagem)) return 'Sem conexão com o servidor.'
  if (/lock timeout/i.test(mensagem)) return 'O banco está ocupado com outra tarefa. Espere um minuto e confira antes de repetir.'
  if (/statement timeout/i.test(mensagem)) return 'O banco demorou demais para responder. Tente de novo.'
  if (/jwt expired/i.test(mensagem)) return 'Sua sessão expirou. Entre novamente.'
  return mensagem
}
