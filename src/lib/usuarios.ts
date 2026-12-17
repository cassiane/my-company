import type { Papel } from "./token";

export function validarSenha(senha: string, confirmacao: string): string | null {
  if (senha.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
  if (senha !== confirmacao) return "A confirmação não é igual à senha.";
  return null;
}

export const PAPEIS: { valor: Papel; nome: string; descricao: string }[] = [
  { valor: "PROFESSOR", nome: "Professor", descricao: "Agenda e chamada, alunos e modalidades" },
  { valor: "FINANCEIRO", nome: "Financeiro", descricao: "Alunos, modalidades, profissionais, entradas, saídas e relatório" },
  { valor: "ADMIN", nome: "Administração", descricao: "Tudo, inclusive criar acessos e definir papéis" },
];

export function nomePapel(papel: Papel): string {
  return PAPEIS.find((p) => p.valor === papel)?.nome ?? papel;
}

export function lerPapel(texto: string): Papel | null {
  return PAPEIS.find((p) => p.valor === texto)?.valor ?? null;
}
