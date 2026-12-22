"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { marcado, texto, type EstadoForm } from "@/lib/form";
import { exigirFinanceiro } from "@/lib/sessao";
import { validarSenha } from "@/lib/usuarios";

/** Acessos de aluno: administração e financeiro. Só mexe em usuários com papel ALUNO. */

/** Confere os alunos escolhidos: existem e não são de outro acesso. */
async function conferirAlunos(ids: string[], usuarioId: string): Promise<string | null> {
  const alunos = await db.aluno.findMany({ where: { id: { in: ids } }, select: { nome: true, usuarioId: true } });
  if (alunos.length !== ids.length) return "Aluno não encontrado.";
  const outro = alunos.find((a) => a.usuarioId && a.usuarioId !== usuarioId);
  return outro ? `${outro.nome} já está em outro acesso.` : null;
}

export async function liberarRegistro(usuarioId: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const usuario = await db.usuario.findFirst({ where: { id: usuarioId, papel: "ALUNO" } });
  if (!usuario) return { erro: "Registro não encontrado." };
  const alunoId = texto(form, "alunoId");
  if (!alunoId) return { erro: "Escolha o aluno deste acesso." };
  if (alunoId === "novo") {
    await db.aluno.create({
      data: { nome: usuario.nome, email: usuario.email, telefone: usuario.telefone, dataNascimento: usuario.dataNascimento, usuarioId },
    });
  } else {
    const erro = await conferirAlunos([alunoId], usuarioId);
    if (erro) return { erro };
    await db.aluno.update({ where: { id: alunoId }, data: { usuarioId } });
  }
  revalidatePath("/alunos", "layout");
  return undefined;
}

/** Apaga um registro que ainda não foi liberado. */
export async function recusarRegistro(usuarioId: string): Promise<EstadoForm> {
  await exigirFinanceiro();
  const { count } = await db.usuario.deleteMany({ where: { id: usuarioId, papel: "ALUNO", alunos: { none: {} } } });
  if (count === 0) return { erro: "Este registro já foi liberado. Abra o acesso para bloquear." };
  revalidatePath("/alunos", "layout");
  return undefined;
}

export async function atualizarAcessoAluno(usuarioId: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const usuario = await db.usuario.findFirst({ where: { id: usuarioId, papel: "ALUNO" } });
  if (!usuario) return { erro: "Acesso não encontrado." };
  const ids = [...new Set(form.getAll("alunos").map(String).filter(Boolean))];
  if (ids.length === 0) return { erro: "Escolha ao menos um aluno. Para tirar o acesso, desmarque “Acesso ativo”." };
  const erro = await conferirAlunos(ids, usuarioId);
  if (erro) return { erro };

  const senha = texto(form, "senha");
  let senhaHash: string | undefined;
  if (senha) {
    const erroSenha = validarSenha(senha, texto(form, "confirmacao"));
    if (erroSenha) return { erro: erroSenha };
    senhaHash = await bcrypt.hash(senha, 10);
  }
  await db.usuario.update({
    where: { id: usuarioId },
    data: { ativo: marcado(form, "ativo"), alunos: { set: ids.map((id) => ({ id })) }, ...(senhaHash && { senhaHash }) },
  });
  revalidatePath("/alunos", "layout");
  redirect("/alunos/acessos");
}
