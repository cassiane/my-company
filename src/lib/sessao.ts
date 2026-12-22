import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import {
  COOKIE_SESSAO,
  DURACAO_SESSAO_SEGUNDOS,
  assinarSessao,
  lerSessao,
  paginaInicial,
  veFinanceiro,
  type DadosSessao,
} from "./token";

export async function iniciarSessao(dados: DadosSessao) {
  const token = await assinarSessao(dados);
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_SESSAO_SEGUNDOS,
  });
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE_SESSAO);
}

/** Qualquer pessoa logada e ainda ativa, inclusive aluno. */
async function usuarioLogado(): Promise<DadosSessao> {
  const sessao = await lerSessao((await cookies()).get(COOKIE_SESSAO)?.value);
  if (!sessao) redirect("/login");
  const usuario = await db.usuario.findUnique({ where: { id: sessao.usuarioId } });
  if (!usuario || !usuario.ativo) redirect("/login");
  return { usuarioId: usuario.id, nome: usuario.nome, papel: usuario.papel };
}

/**
 * Pessoa da equipe (administração, financeiro ou professor). O aluno nunca passa
 * daqui: ele só usa as telas e ações da área do aluno (`exigirAluno`).
 */
export async function exigirUsuario(): Promise<DadosSessao> {
  const usuario = await usuarioLogado();
  if (usuario.papel === "ALUNO") redirect(paginaInicial("ALUNO"));
  return usuario;
}

/** Acesso de aluno, com os alunos ligados a ele (nenhum = aguardando liberação). */
export async function exigirAluno() {
  const usuario = await usuarioLogado();
  if (usuario.papel !== "ALUNO") redirect(paginaInicial(usuario.papel));
  const alunos = await db.aluno.findMany({
    where: { usuarioId: usuario.usuarioId, ativo: true },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true },
  });
  return { ...usuario, alunos };
}

/** Só administração. Professores voltam para o início. */
export async function exigirAdmin(): Promise<DadosSessao> {
  const usuario = await exigirUsuario();
  if (usuario.papel !== "ADMIN") redirect("/");
  return usuario;
}

/** Administração ou financeiro. */
export async function exigirFinanceiro(): Promise<DadosSessao> {
  const usuario = await exigirUsuario();
  if (!veFinanceiro(usuario.papel)) redirect("/");
  return usuario;
}
