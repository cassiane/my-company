"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { marcado, texto, type EstadoForm } from "@/lib/form";
import { exigirAdmin } from "@/lib/sessao";
import { lerPapel, validarSenha } from "@/lib/usuarios";
import { novaChave, resumoChave } from "@/lib/chaveAssistente";

/** Profissional ligado ao acesso (vazio = nenhum). Um profissional só pode ter um acesso. */
async function lerProfissional(form: FormData, usuarioId?: string): Promise<{ profissionalId: string | null } | { erro: string }> {
  const profissionalId = texto(form, "profissionalId") || null;
  if (!profissionalId) return { profissionalId };
  const prof = await db.profissional.findUnique({ where: { id: profissionalId }, select: { nome: true, usuario: { select: { id: true, nome: true } } } });
  if (!prof) return { erro: "Profissional não encontrado." };
  if (prof.usuario && prof.usuario.id !== usuarioId) return { erro: `${prof.nome} já está ligado(a) ao acesso de ${prof.usuario.nome}.` };
  return { profissionalId };
}

export async function criarUsuario(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirAdmin();
  const nome = texto(form, "nome");
  const email = texto(form, "email").toLowerCase();
  const papel = lerPapel(texto(form, "papel"));
  if (!nome || !email) return { erro: "Preencha nome e e-mail." };
  if (!papel) return { erro: "Escolha o papel." };
  const erroSenha = validarSenha(texto(form, "senha"), texto(form, "confirmacao"));
  if (erroSenha) return { erro: erroSenha };
  if (await db.usuario.findUnique({ where: { email } })) {
    return { erro: "Já existe um acesso com este e-mail." };
  }
  const prof = await lerProfissional(form);
  if ("erro" in prof) return prof;
  await db.usuario.create({
    data: { nome, email, papel, profissionalId: prof.profissionalId, senhaHash: await bcrypt.hash(texto(form, "senha"), 10) },
  });
  revalidatePath("/usuarios");
  redirect("/usuarios");
}

export async function atualizarUsuario(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  const eu = await exigirAdmin();
  const nome = texto(form, "nome");
  const email = texto(form, "email").toLowerCase();
  const papel = lerPapel(texto(form, "papel"));
  const ativo = marcado(form, "ativo");
  if (!nome || !email) return { erro: "Preencha nome e e-mail." };
  if (!papel) return { erro: "Escolha o papel." };

  if (id === eu.usuarioId && (papel !== "ADMIN" || !ativo)) {
    return { erro: "Você não pode tirar o seu próprio acesso de administração." };
  }
  // Acesso de aluno não vira acesso da equipe por aqui (é cuidado em Alunos > Acessos de alunos).
  if ((await db.usuario.findUnique({ where: { id }, select: { papel: true } }))?.papel === "ALUNO") {
    return { erro: "Este é um acesso de aluno." };
  }
  const outro = await db.usuario.findUnique({ where: { email } });
  if (outro && outro.id !== id) return { erro: "Já existe um acesso com este e-mail." };

  const novaSenha = texto(form, "senha");
  let senhaHash: string | undefined;
  if (novaSenha) {
    const erroSenha = validarSenha(novaSenha, texto(form, "confirmacao"));
    if (erroSenha) return { erro: erroSenha };
    senhaHash = await bcrypt.hash(novaSenha, 10);
  }

  const prof = await lerProfissional(form, id);
  if ("erro" in prof) return prof;
  await db.usuario.update({ where: { id }, data: { nome, email, papel, ativo, profissionalId: prof.profissionalId, ...(senhaHash && { senhaHash }) } });
  revalidatePath("/usuarios");
  redirect("/usuarios");
}

export type EstadoChave = { chave?: string; erro?: string } | undefined;

/** Gera uma nova chave do assistente (a anterior deixa de valer). Mostrada uma única vez. */
export async function gerarChaveAssistente(): Promise<EstadoChave> {
  const admin = await exigirAdmin();
  const chave = novaChave();
  const hash = await resumoChave(chave);
  await db.$transaction([
    db.chaveAssistente.deleteMany({}),
    db.chaveAssistente.create({ data: { hash, criadaPor: admin.nome } }),
  ]);
  revalidatePath("/usuarios");
  return { chave };
}

/** Desliga o assistente: nenhuma chave vale mais. */
export async function desligarChaveAssistente(): Promise<EstadoChave> {
  await exigirAdmin();
  await db.chaveAssistente.deleteMany({});
  revalidatePath("/usuarios");
  return undefined;
}
