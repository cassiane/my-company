"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { texto, type EstadoForm } from "@/lib/form";
import { iniciarSessao } from "@/lib/sessao";
import { validarSenha } from "@/lib/usuarios";

export async function criarPrimeiroAcesso(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  if ((await db.usuario.count()) > 0) redirect("/login");
  const nome = texto(form, "nome");
  const email = texto(form, "email").toLowerCase();
  const senha = texto(form, "senha");
  if (!nome || !email) return { erro: "Preencha nome e e-mail." };
  const erroSenha = validarSenha(senha, texto(form, "confirmacao"));
  if (erroSenha) return { erro: erroSenha };

  const usuario = await db.usuario.create({
    data: { nome, email, senhaHash: await bcrypt.hash(senha, 10), papel: "ADMIN" },
  });
  await iniciarSessao({ usuarioId: usuario.id, nome: usuario.nome, papel: usuario.papel });
  redirect("/");
}
