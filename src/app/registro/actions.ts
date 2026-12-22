"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { textoParaData } from "@/lib/datas";
import { db } from "@/lib/db";
import { texto, type EstadoForm } from "@/lib/form";
import { iniciarSessao } from "@/lib/sessao";
import { validarSenha } from "@/lib/usuarios";

/**
 * Registro feito pelo próprio aluno (ou responsável). O acesso nasce sem nenhum
 * aluno ligado: não mostra dado algum até a equipe conferir e liberar.
 */
export async function registrarAluno(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  // Antes do primeiro acesso da administração não há registro de aluno.
  if ((await db.usuario.count({ where: { papel: "ADMIN" } })) === 0) redirect("/login");
  const nome = texto(form, "nome").slice(0, 120);
  const email = texto(form, "email").toLowerCase().slice(0, 200);
  const telefone = texto(form, "telefone").slice(0, 30);
  if (!nome || !email || !telefone) return { erro: "Preencha nome, telefone e e-mail." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { erro: "E-mail inválido." };
  const nascimento = texto(form, "dataNascimento");
  const dataNascimento = nascimento ? textoParaData(nascimento) : null;
  if (nascimento && !dataNascimento) return { erro: "Data de nascimento inválida." };
  const erroSenha = validarSenha(texto(form, "senha"), texto(form, "confirmacao"));
  if (erroSenha) return { erro: erroSenha };

  let usuario;
  try {
    usuario = await db.usuario.create({
      data: { nome, email, telefone, dataNascimento, papel: "ALUNO", senhaHash: await bcrypt.hash(texto(form, "senha"), 10) },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { erro: "Já existe um acesso com este e-mail. Entre com a sua senha ou fale com a escola." };
    }
    throw e;
  }
  await iniciarSessao({ usuarioId: usuario.id, nome: usuario.nome, papel: usuario.papel });
  redirect("/aluno");
}
