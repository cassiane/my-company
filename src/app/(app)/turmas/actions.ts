"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { marcado, texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { validarFoto } from "@/lib/modalidades";
import { exigirAdmin, exigirFinanceiro } from "@/lib/sessao";

function lerCapacidade(valor: string): number | null {
  const n = Number(valor);
  return valor && Number.isInteger(n) && n > 0 ? n : null;
}

function lerTurma(form: FormData, podeValor: boolean) {
  const nome = texto(form, "nome");
  if (!nome) return { erro: "Informe o nome da modalidade." } as const;
  const cap = texto(form, "capacidade");
  if (cap && lerCapacidade(cap) === null) return { erro: "Vagas precisa ser um número inteiro maior que zero." } as const;

  // Quem não vê valores (professores) não mexe na mensalidade.
  let mensalidadeCentavos: number | null | undefined = undefined;
  if (podeValor) {
    const valor = texto(form, "mensalidade");
    mensalidadeCentavos = valor ? reaisParaCentavos(valor) : null;
    if (valor && mensalidadeCentavos === null) return { erro: "Valor da mensalidade inválido." } as const;
  }
  return {
    dados: {
      nome,
      descricao: textoOuNulo(form, "descricao"),
      diasHorario: textoOuNulo(form, "diasHorario"),
      profissionalId: textoOuNulo(form, "profissionalId"),
      capacidade: lerCapacidade(texto(form, "capacidade")),
      ativa: marcado(form, "ativa"),
      ...(mensalidadeCentavos !== undefined && { mensalidadeCentavos }),
    },
  } as const;
}

/** Foto enviada no formulário (null = nenhuma nova). */
async function lerFoto(form: FormData) {
  const foto = form.get("foto");
  if (!(foto instanceof File) || foto.size === 0) return { foto: null } as const;
  const erro = validarFoto(foto);
  if (erro) return { erro } as const;
  return { foto: { arquivo: new Uint8Array(await foto.arrayBuffer()), tipo: foto.type } } as const;
}

function atualizarTelas() {
  revalidatePath("/turmas", "layout");
  revalidatePath("/aluno", "layout");
}

export async function criarTurma(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerTurma(form, true);
  if ("erro" in lido) return { erro: lido.erro };
  const f = await lerFoto(form);
  if ("erro" in f) return { erro: f.erro };
  await db.turma.create({ data: { ...lido.dados, ...(f.foto && { foto: { create: f.foto } }) } });
  atualizarTelas();
  redirect("/turmas");
}

export async function atualizarTurma(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerTurma(form, true);
  if ("erro" in lido) return { erro: lido.erro };
  const f = await lerFoto(form);
  if ("erro" in f) return { erro: f.erro };
  await db.$transaction([
    db.turma.update({ where: { id }, data: lido.dados }),
    ...(f.foto ? [db.fotoTurma.upsert({ where: { turmaId: id }, create: { turmaId: id, ...f.foto }, update: f.foto })] : []),
    ...(!f.foto && marcado(form, "removerFoto") ? [db.fotoTurma.deleteMany({ where: { turmaId: id } })] : []),
  ]);
  atualizarTelas();
  redirect("/turmas");
}

export async function excluirTurma(id: string): Promise<EstadoForm> {
  await exigirAdmin();
  await db.turma.delete({ where: { id } });
  atualizarTelas();
  redirect("/turmas");
}
