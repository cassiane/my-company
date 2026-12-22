"use server";

import { db } from "@/lib/db";
import { HORAS_LINK_EQUIPE, criarTokenSenha } from "@/lib/recuperacao";
import { exigirFinanceiro } from "@/lib/sessao";

/** A equipe gera o link de nova senha. O financeiro só gera para alunos; para a equipe, só a administração. */
export async function gerarLinkSenha(usuarioId: string): Promise<{ token?: string; erro?: string }> {
  const eu = await exigirFinanceiro();
  const usuario = await db.usuario.findUnique({ where: { id: usuarioId }, select: { papel: true, ativo: true } });
  if (!usuario || (usuario.papel !== "ALUNO" && eu.papel !== "ADMIN")) return { erro: "Você não pode gerar link para este acesso." };
  if (!usuario.ativo) return { erro: "Este acesso está bloqueado." };
  // Sem revalidar a tela: o pedido sairia da lista junto com o link que a equipe precisa copiar.
  const token = await criarTokenSenha(usuarioId, HORAS_LINK_EQUIPE * 60, false);
  return { token };
}
