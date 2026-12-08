import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import {
  COOKIE_SESSAO,
  DURACAO_SESSAO_SEGUNDOS,
  assinarSessao,
  lerSessao,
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

/** Usuário logado e ainda ativo; manda para o login se não houver. */
export async function exigirUsuario(): Promise<DadosSessao> {
  const sessao = await lerSessao((await cookies()).get(COOKIE_SESSAO)?.value);
  if (!sessao) redirect("/login");
  const usuario = await db.usuario.findUnique({ where: { id: sessao.usuarioId } });
  if (!usuario || !usuario.ativo) redirect("/login");
  return { usuarioId: usuario.id, nome: usuario.nome, papel: usuario.papel };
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
