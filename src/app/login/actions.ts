"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { texto, type EstadoForm } from "@/lib/form";
import { encerrarSessao, iniciarSessao } from "@/lib/sessao";
import { paginaInicial } from "@/lib/token";

export async function entrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const email = texto(form, "email").toLowerCase();
  const senha = texto(form, "senha");
  const usuario = await db.usuario.findUnique({ where: { email } });
  if (!usuario || !usuario.ativo || !(await bcrypt.compare(senha, usuario.senhaHash))) {
    return { erro: "E-mail ou senha incorretos." };
  }
  await iniciarSessao({ usuarioId: usuario.id, nome: usuario.nome, papel: usuario.papel });
  redirect(paginaInicial(usuario.papel));
}

export async function sair() {
  await encerrarSessao();
  redirect("/login");
}
