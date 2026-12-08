"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { textoParaData } from "@/lib/datas";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { marcado, texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { exigirAdmin, exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";

async function lerAluno(form: FormData, podeValor: boolean) {
  const nome = texto(form, "nome");
  if (!nome) return { erro: "Informe o nome do aluno." } as const;

  const nascimento = texto(form, "dataNascimento");
  const dataNascimento = nascimento ? textoParaData(nascimento) : null;
  if (nascimento && !dataNascimento) return { erro: "Data de nascimento inválida." } as const;

  let mensalidadeCentavos: number | null | undefined = undefined; // undefined = não mexe
  if (podeValor) {
    const valor = texto(form, "mensalidade");
    mensalidadeCentavos = valor ? reaisParaCentavos(valor) : null;
    if (valor && mensalidadeCentavos === null) return { erro: "Valor da mensalidade inválido." } as const;
  }

  const turmaIds = form.getAll("turmas").map(String);
  return {
    dados: {
      nome,
      dataNascimento,
      responsavel: textoOuNulo(form, "responsavel"),
      telefone: textoOuNulo(form, "telefone"),
      email: textoOuNulo(form, "email"),
      observacoes: textoOuNulo(form, "observacoes"),
      ativo: marcado(form, "ativo"),
      ...(mensalidadeCentavos !== undefined && { mensalidadeCentavos }),
    },
    turmaIds,
  } as const;
}

export async function criarAluno(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await exigirUsuario();
  const lido = await lerAluno(form, veFinanceiro(usuario.papel));
  if ("erro" in lido) return { erro: lido.erro };
  await db.aluno.create({
    data: { ...lido.dados, turmas: { create: lido.turmaIds.map((turmaId) => ({ turmaId })) } },
  });
  revalidatePath("/alunos");
  redirect("/alunos");
}

export async function atualizarAluno(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await exigirUsuario();
  const lido = await lerAluno(form, veFinanceiro(usuario.papel));
  if ("erro" in lido) return { erro: lido.erro };
  await db.$transaction([
    db.aluno.update({ where: { id }, data: lido.dados }),
    db.matricula.deleteMany({ where: { alunoId: id, turmaId: { notIn: lido.turmaIds } } }),
    db.matricula.createMany({
      data: lido.turmaIds.map((turmaId) => ({ alunoId: id, turmaId })),
      skipDuplicates: true,
    }),
  ]);
  revalidatePath("/alunos");
  redirect("/alunos");
}

export async function excluirAluno(id: string): Promise<EstadoForm> {
  await exigirAdmin();
  const mensalidades = await db.entrada.count({ where: { alunoId: id } });
  if (mensalidades > 0) {
    return {
      erro: `Este aluno tem ${mensalidades} mensalidade(s) lançada(s). Desmarque "Ativo" em vez de excluir, para manter o histórico.`,
    };
  }
  await db.aluno.delete({ where: { id } });
  revalidatePath("/alunos");
  redirect("/alunos");
}

