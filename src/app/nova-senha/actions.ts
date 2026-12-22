"use server";

import bcrypt from "bcryptjs";
import { resumoChave } from "@/lib/chaveAssistente";
import { db } from "@/lib/db";
import { texto } from "@/lib/form";
import { validarSenha } from "@/lib/usuarios";

export type EstadoNovaSenha = { erro?: string; salva?: boolean } | undefined;

/** Troca a senha de quem tem o link. O link vale uma vez só. */
export async function salvarNovaSenha(_: EstadoNovaSenha, form: FormData): Promise<EstadoNovaSenha> {
  const erro = validarSenha(texto(form, "senha"), texto(form, "confirmacao"));
  if (erro) return { erro };
  const tokenHash = await resumoChave(texto(form, "token"));
  const senhaHash = await bcrypt.hash(texto(form, "senha"), 10);
  const trocou = await db.$transaction(async (tx) => {
    const r = await tx.recuperacaoSenha.findUnique({ where: { tokenHash }, select: { usuarioId: true } });
    if (!r) return false;
    // Só quem apagar o pedido troca a senha: dois envios juntos não valem duas vezes.
    const { count } = await tx.recuperacaoSenha.deleteMany({ where: { tokenHash, expiraEm: { gt: new Date() }, usuario: { ativo: true } } });
    if (count === 0) return false;
    await tx.usuario.update({ where: { id: r.usuarioId }, data: { senhaHash } });
    return true;
  });
  return trocou ? { salva: true } : { erro: "Este link não vale mais. Peça um novo em “Esqueci minha senha”." };
}
