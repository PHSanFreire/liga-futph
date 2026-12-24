// Mostra a aba ativa rolando só a barra, para o lado. O scrollIntoView também puxava a página inteira para baixo.
export function mostrarNaBarra(aba) {
  const barra = aba?.parentElement
  if (!barra) return
  const a = aba.getBoundingClientRect()
  const b = barra.getBoundingClientRect()
  if (a.left < b.left) barra.scrollLeft -= b.left - a.left
  else if (a.right > b.right) barra.scrollLeft += a.right - b.right
}
