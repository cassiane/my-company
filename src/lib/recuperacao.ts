import "server-only";
import type { Prisma } from "@prisma/client";
import { novoSegredo, resumoChave } from "./chaveAssistente";
import { db } from "./db";

/** Validade do link: curta por e-mail; maior quando a equipe envia à mão. */
export const MINUTOS_LINK_EMAIL = 60;
export const HORAS_LINK_EQUIPE = 24;

/**
 * Staging: o site inteiro já exige o login da Vercel e usa o banco de teste, então
 * a senha pode ser trocada na hora, só com o e-mail. As duas condições precisam
 * valer; em produção VERCEL_ENV é "production" e isto nunca liga.
 */
export function trocaDiretaNoStaging(): boolean {
  return process.env.VERCEL_ENV === "preview" && !!process.env.STAGING_DATABASE_URL;
}

/** Cria o link de nova senha do usuário; o anterior deixa de valer. */
export async function criarTokenSenha(usuarioId: string, minutos: number, pedido: boolean): Promise<string> {
  const token = novoSegredo();
  const dados = { tokenHash: await resumoChave(token), expiraEm: new Date(Date.now() + minutos * 60_000), criadoEm: new Date(), pedido };
  await db.recuperacaoSenha.upsert({ where: { usuarioId }, create: { usuarioId, ...dados }, update: dados });
  return token;
}

/** Pedidos que a equipe precisa atender: feitos pela pessoa e sem link válido. */
function pendentes(usuario: Prisma.UsuarioWhereInput): Prisma.RecuperacaoSenhaWhereInput {
  return { pedido: true, usuario: { ...usuario, ativo: true }, OR: [{ tokenHash: null }, { expiraEm: { lt: new Date() } }] };
}

export function contarPedidosDeSenha(usuario: Prisma.UsuarioWhereInput) {
  return db.recuperacaoSenha.count({ where: pendentes(usuario) });
}

export async function pedidosDeSenha(usuario: Prisma.UsuarioWhereInput) {
  const lista = await db.recuperacaoSenha.findMany({
    where: pendentes(usuario),
    orderBy: { criadoEm: "asc" },
    select: { criadoEm: true, usuario: { select: { id: true, nome: true, email: true, telefone: true } } },
  });
  return lista.map((p) => ({ ...p.usuario, criadoEm: p.criadoEm }));
}
