/** Pesquisa e paginação da lista de alunos na tela de turma. */

export const POR_PAGINA = 5;

export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Ordem: quem já estava na turma primeiro, depois os demais (cada grupo por nome). */
export function ordenarAlunos<T extends { id: string; nome: string }>(alunos: T[], jaNaTurma: string[]): T[] {
  const na = new Set(jaNaTurma);
  return [...alunos].sort((a, b) => {
    const pa = na.has(a.id) ? 0 : 1;
    const pb = na.has(b.id) ? 0 : 1;
    return pa - pb || a.nome.localeCompare(b.nome, "pt-BR");
  });
}

/** Filtra pelo nome (sem diferenciar acentos e maiúsculas) e devolve a página pedida. */
export function paginaDeAlunos<T extends { nome: string }>(alunos: T[], busca: string, pagina: number) {
  const termo = normalizar(busca);
  const filtrados = termo ? alunos.filter((a) => normalizar(a.nome).includes(termo)) : alunos;
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const atual = Math.min(Math.max(1, pagina), totalPaginas);
  return {
    itens: filtrados.slice((atual - 1) * POR_PAGINA, atual * POR_PAGINA),
    total: filtrados.length,
    pagina: atual,
    totalPaginas,
  };
}
