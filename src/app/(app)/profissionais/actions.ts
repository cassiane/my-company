"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { marcado, texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { exigirFinanceiro } from "@/lib/sessao";

function lerProfissional(form: FormData) {
  const nome = texto(form, "nome");
  if (!nome) return { erro: "Informe o nome do profissional." } as const;
  return {
    dados: {
      nome,
      funcao: textoOuNulo(form, "funcao"),
      cpf: textoOuNulo(form, "cpf"),
      telefone: textoOuNulo(form, "telefone"),
      email: textoOuNulo(form, "email"),
      ativo: marcado(form, "ativo"),
    },
  } as const;
}

function cpfRepetido(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

export async function criarProfissional(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerProfissional(form);
  if ("erro" in lido) return { erro: lido.erro };
  try {
    await db.profissional.create({ data: lido.dados });
  } catch (e) {
    if (cpfRepetido(e)) return { erro: "Já existe um profissional com este CPF." };
    throw e;
  }
  revalidatePath("/profissionais");
  redirect("/profissionais");
}

export async function atualizarProfissional(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerProfissional(form);
  if ("erro" in lido) return { erro: lido.erro };
  try {
    await db.profissional.update({ where: { id }, data: lido.dados });
  } catch (e) {
    if (cpfRepetido(e)) return { erro: "Já existe um profissional com este CPF." };
    throw e;
  }
  revalidatePath("/profissionais");
  redirect("/profissionais");
}

export async function excluirProfissional(id: string): Promise<EstadoForm> {
  await exigirFinanceiro();
  await db.profissional.delete({ where: { id } });
  revalidatePath("/profissionais");
  redirect("/profissionais");
}
