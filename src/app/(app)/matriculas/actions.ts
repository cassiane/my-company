"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { formatarMes, mesAtual, mesParaData, textoParaData } from "@/lib/datas";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { hojeSP, lerSituacao, validarComprovante } from "@/lib/matriculas";
import { camposPreco, cobraPorVezes } from "@/lib/mensalidade";
import { lerFormaPagamento } from "@/lib/pagamento";
import { exigirFinanceiro } from "@/lib/sessao";

function atualizarTelas(alunoId: string) {
  revalidatePath("/matriculas", "layout");
  revalidatePath("/aluno", "layout");
  revalidatePath(`/matriculas/aluno/${alunoId}`);
  revalidatePath("/entradas");
  revalidatePath("/turmas");
  revalidatePath("/agenda", "layout");
}

/** Matricula um aluno numa modalidade (ou reativa uma matrícula pausada/cancelada). */
export async function criarMatricula(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const alunoId = texto(form, "alunoId");
  if (!alunoId) return { erro: "Escolha o aluno." };
  const turmaId = texto(form, "turmaId");
  if (!turmaId) return { erro: "Escolha a modalidade." };
  const dataInicio = textoParaData(texto(form, "dataInicio") || hojeSP());
  if (!dataInicio) return { erro: "Data de início inválida." };

  const existente = await db.matricula.findUnique({ where: { alunoId_turmaId: { alunoId, turmaId } } });
  if (existente?.situacao === "ATIVA") return { erro: "Este aluno já tem matrícula ativa nesta modalidade." };
  if (existente) {
    await db.matricula.update({ where: { alunoId_turmaId: { alunoId, turmaId } }, data: { situacao: "ATIVA", dataInicio } });
  } else {
    await db.matricula.create({ data: { alunoId, turmaId, dataInicio } });
  }
  atualizarTelas(alunoId);
  redirect(`/matriculas/aluno/${alunoId}`);
}

/** Muda a situação (ativa, pausada, cancelada) de uma matrícula. */
export async function mudarSituacao(alunoId: string, turmaId: string, situacaoTexto: string): Promise<EstadoForm> {
  await exigirFinanceiro();
  const situacao = lerSituacao(situacaoTexto);
  if (!situacao) return { erro: "Situação inválida." };
  await db.matricula.update({ where: { alunoId_turmaId: { alunoId, turmaId } }, data: { situacao } });
  atualizarTelas(alunoId);
  return undefined;
}

/** Escolhe os horários da modalidade que o aluno frequenta (todos marcados = sem restrição). */
export async function definirHorarios(alunoId: string, turmaId: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const daTurma = (await db.horarioTurma.findMany({ where: { turmaId }, select: { id: true } })).map((h) => h.id);
  const marcados = new Set(form.getAll("horarios").map(String));
  const escolhidos = daTurma.filter((id) => marcados.has(id));
  if (escolhidos.length === 0) return { erro: "Marque ao menos um horário." };
  const turma = await db.turma.findUniqueOrThrow({ where: { id: turmaId }, select: camposPreco });
  // Se o valor depende das aulas por semana, "todos" também fica marcado: vazio é quem ainda não foi definido.
  const gravar = escolhidos.length === daTurma.length && !cobraPorVezes(turma) ? [] : escolhidos;
  await db.$transaction([
    db.matriculaHorario.deleteMany({ where: { alunoId, turmaId } }),
    db.matriculaHorario.createMany({ data: gravar.map((horarioId) => ({ alunoId, turmaId, horarioId })) }),
  ]);
  atualizarTelas(alunoId);
  return { erro: undefined };
}

/** Apaga uma matrícula feita por engano (as mensalidades já lançadas continuam). */
export async function excluirMatricula(alunoId: string, turmaId: string): Promise<EstadoForm> {
  await exigirFinanceiro();
  await db.matricula.delete({ where: { alunoId_turmaId: { alunoId, turmaId } } });
  atualizarTelas(alunoId);
  redirect(`/matriculas/aluno/${alunoId}`);
}

/**
 * Renova a matrícula do aluno no mês: um pagamento (forma + comprovante) que
 * cobre as modalidades marcadas. Cada modalidade vira uma entrada (mensalidade).
 */
export async function renovarMatricula(alunoId: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const mes = texto(form, "competencia");
  const competencia = mesParaData(mes);
  if (!competencia) return { erro: "Informe o mês da renovação." };
  const dataPagamento = textoParaData(texto(form, "dataPagamento"));
  if (!dataPagamento) return { erro: "Informe a data do pagamento." };
  const formaPagamento = lerFormaPagamento(texto(form, "formaPagamento"));
  if (!formaPagamento) return { erro: "Escolha a forma de pagamento." };

  const turmaIds = [...new Set(form.getAll("turmas").map(String))];
  if (turmaIds.length === 0) return { erro: "Marque ao menos uma modalidade para renovar." };

  const matriculas = await db.matricula.findMany({
    where: { alunoId, turmaId: { in: turmaIds } },
    include: { turma: { select: { nome: true } } },
  });
  if (matriculas.length !== turmaIds.length) return { erro: "Alguma modalidade marcada não é matrícula deste aluno." };
  if (matriculas.some((m) => m.situacao === "CANCELADA")) return { erro: "Matrícula cancelada não pode ser renovada. Reative-a antes." };

  const itens: { turmaId: string; valorCentavos: number }[] = [];
  for (const m of matriculas) {
    const valorCentavos = reaisParaCentavos(texto(form, `valor_${m.turmaId}`));
    if (!valorCentavos) return { erro: `Informe o valor de ${m.turma.nome}.` };
    itens.push({ turmaId: m.turmaId, valorCentavos });
  }

  const jaRenovadas = await db.entrada.findMany({
    where: { alunoId, competencia, renovacaoId: { not: null }, turmaId: { in: turmaIds } },
    include: { turma: { select: { nome: true } } },
  });
  if (jaRenovadas.length > 0) {
    const nomes = jaRenovadas.map((e) => e.turma?.nome).join(", ");
    return { erro: `Já existe renovação de ${formatarMes(competencia)} para: ${nomes}.` };
  }

  const arquivo = form.get("comprovante");
  const comprovante = arquivo instanceof File && arquivo.size > 0 ? arquivo : null;
  const erroArquivo = validarComprovante(comprovante);
  if (erroArquivo) return { erro: erroArquivo };

  // Comprovante que o aluno enviou pela área dele (vale quando a equipe não anexa outro).
  const comprovanteAlunoId = texto(form, "comprovanteAlunoId");
  const doAluno = comprovanteAlunoId
    ? await db.comprovanteAluno.findFirst({ where: { id: comprovanteAlunoId, alunoId, status: "ENVIADO" } })
    : null;
  if (comprovanteAlunoId && !doAluno) return { erro: "O comprovante enviado pelo aluno já foi conferido ou excluído." };

  const observacoes = textoOuNulo(form, "observacoes");
  await db.$transaction([
    db.renovacao.create({
      data: {
        alunoId,
        competencia,
        dataPagamento,
        formaPagamento,
        observacoes,
        ...(comprovante
          ? {
              comprovanteNome: comprovante.name.slice(0, 200),
              comprovanteTipo: comprovante.type,
              comprovante: new Uint8Array(await comprovante.arrayBuffer()),
            }
          : doAluno && {
              comprovanteNome: doAluno.arquivoNome,
              comprovanteTipo: doAluno.arquivoTipo,
              comprovante: new Uint8Array(doAluno.arquivo),
            }),
        ...(doAluno && { comprovantesAluno: { connect: { id: doAluno.id } } }),
        entradas: {
          create: itens.map((i) => ({ alunoId, turmaId: i.turmaId, competencia, dataPagamento, formaPagamento, valorCentavos: i.valorCentavos, observacoes })),
        },
      },
    }),
    ...(doAluno ? [db.comprovanteAluno.update({ where: { id: doAluno.id }, data: { status: "ACEITO" } })] : []),
    // Renovar o mês atual (ou um mês futuro) deixa a matrícula ativa de novo.
    ...(mes >= mesAtual()
      ? [db.matricula.updateMany({ where: { alunoId, turmaId: { in: turmaIds } }, data: { situacao: "ATIVA" } })]
      : []),
  ]);
  atualizarTelas(alunoId);
  redirect(`/matriculas/aluno/${alunoId}`);
}

/** Desfaz uma renovação (apaga também as mensalidades que ela gerou). */
export async function excluirRenovacao(id: string): Promise<EstadoForm> {
  await exigirFinanceiro();
  // O comprovante que o aluno enviou volta para a conferência.
  const [, r] = await db.$transaction([
    db.comprovanteAluno.updateMany({ where: { renovacaoId: id }, data: { status: "ENVIADO" } }),
    db.renovacao.delete({ where: { id } }),
  ]);
  atualizarTelas(r.alunoId);
  redirect(`/matriculas/aluno/${r.alunoId}`);
}
