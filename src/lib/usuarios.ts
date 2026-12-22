import type { Papel } from "./token";

export function validarSenha(senha: string, confirmacao: string): string | null {
  if (senha.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
  if (senha !== confirmacao) return "A confirmação não é igual à senha.";
  return null;
}

/** Papéis da equipe, escolhidos em Acessos. O papel ALUNO vem só do registro do aluno. */
export const PAPEIS: { valor: Papel; nome: string; descricao: string }[] = [
  { valor: "PROFESSOR", nome: "Professor", descricao: "Início com as aulas de hoje e os valores dele, agenda e chamada das próprias aulas" },
  { valor: "FINANCEIRO", nome: "Financeiro", descricao: "Alunos, modalidades, matrículas, agenda, profissionais, entradas, saídas e relatório" },
  { valor: "ADMIN", nome: "Administração", descricao: "Tudo, inclusive criar acessos e definir papéis" },
];

export function nomePapel(papel: Papel): string {
  if (papel === "ALUNO") return "Aluno";
  return PAPEIS.find((p) => p.valor === papel)?.nome ?? papel;
}

export function lerPapel(texto: string): Papel | null {
  return PAPEIS.find((p) => p.valor === texto)?.valor ?? null;
}
