"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { marcado, texto, type EstadoForm } from "@/lib/form";
import { exigirAdmin } from "@/lib/sessao";
import { lerPapel, validarSenha } from "@/lib/usuarios";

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
  await db.usuario.create({
    data: { nome, email, papel, senhaHash: await bcrypt.hash(texto(form, "senha"), 10) },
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
  const outro = await db.usuario.findUnique({ where: { email } });
  if (outro && outro.id !== id) return { erro: "Já existe um acesso com este e-mail." };

  const novaSenha = texto(form, "senha");
  let senhaHash: string | undefined;
  if (novaSenha) {
    const erroSenha = validarSenha(novaSenha, texto(form, "confirmacao"));
    if (erroSenha) return { erro: erroSenha };
    senhaHash = await bcrypt.hash(novaSenha, 10);
  }

  await db.usuario.update({ where: { id }, data: { nome, email, papel, ativo, ...(senhaHash && { senhaHash }) } });
  revalidatePath("/usuarios");
  redirect("/usuarios");
}
