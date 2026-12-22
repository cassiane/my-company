"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { hojeSP } from "@/lib/agenda";
import { textoParaData } from "@/lib/datas";
import { db } from "@/lib/db";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { marcado, texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { cabeNoCadastro, horariosVigentes, lerDiasEHora, planejarHorarios, type DiasEHora } from "@/lib/horariosModalidade";
import { categoriaExistente, validarFoto } from "@/lib/modalidades";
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
  const porVezes: { mensalidade2xCentavos?: number | null; mensalidade3xCentavos?: number | null } = {};
  let experimentalCentavos: number | null | undefined = undefined;
  if (podeValor) {
    const valor = texto(form, "mensalidade");
    mensalidadeCentavos = valor ? reaisParaCentavos(valor) : null;
    if (valor && mensalidadeCentavos === null) return { erro: "Valor da mensalidade inválido." } as const;
    for (const [vezes, campo] of [["2x", "mensalidade2xCentavos"], ["3x", "mensalidade3xCentavos"]] as const) {
      const digitado = texto(form, `mensalidade${vezes}`);
      const centavos = digitado ? reaisParaCentavos(digitado) : null;
      if (digitado && centavos === null) return { erro: `Valor da mensalidade de ${vezes} na semana inválido.` } as const;
      porVezes[campo] = centavos;
    }
    if (mensalidadeCentavos === null && (porVezes.mensalidade2xCentavos != null || porVezes.mensalidade3xCentavos != null)) {
      return { erro: "Informe também o valor da mensalidade de 1x na semana." } as const;
    }
    const experimental = texto(form, "experimental");
    experimentalCentavos = experimental ? reaisParaCentavos(experimental) : null;
    if (experimental && experimentalCentavos === null) return { erro: "Valor da aula experimental inválido." } as const;
  }
  return {
    dados: {
      nome,
      descricao: textoOuNulo(form, "descricao"),
      profissionalId: textoOuNulo(form, "profissionalId"),
      capacidade: lerCapacidade(texto(form, "capacidade")),
      ativa: marcado(form, "ativa"),
      ...(mensalidadeCentavos !== undefined && { mensalidadeCentavos }),
      ...porVezes,
      ...(experimentalCentavos !== undefined && { experimentalCentavos }),
    },
  } as const;
}

/** Categoria do formulário, na grafia já usada por outra modalidade. */
async function lerCategoria(form: FormData, turmaId?: string) {
  const outras = await db.turma.findMany({ where: { categoria: { not: null }, ...(turmaId && { id: { not: turmaId } }) }, distinct: ["categoria"], select: { categoria: true } });
  return categoriaExistente(texto(form, "categoria"), outras.map((t) => t.categoria!));
}

/** Foto enviada no formulário (null = nenhuma nova). */
async function lerFoto(form: FormData) {
  const foto = form.get("foto");
  if (!(foto instanceof File) || foto.size === 0) return { foto: null } as const;
  const erro = validarFoto(foto);
  if (erro) return { erro } as const;
  return { foto: { arquivo: new Uint8Array(await foto.arrayBuffer()), tipo: foto.type } } as const;
}

/** Dias e hora do formulário (undefined = a modalidade só se edita na agenda). */
function lerHorarios(form: FormData): { erro: string } | { valor: DiasEHora | null | undefined } {
  if (!marcado(form, "editaHorarios")) return { valor: undefined };
  return lerDiasEHora(form.getAll("dias").map(String), texto(form, "horaInicio"), texto(form, "horaFim"), texto(form, "frequencia"), texto(form, "desde"));
}

/** Deixa a agenda com os dias e a hora escolhidos. Devolve o erro, se houver. */
async function gravarHorarios(tx: Prisma.TransactionClient, turmaId: string, novo: DiasEHora | null): Promise<string | null> {
  const todos = await tx.horarioTurma.findMany({ where: { turmaId }, include: { instrutores: { select: { id: true } } }, orderBy: { criadoEm: "asc" } });
  const vigentes = horariosVigentes(todos, hojeSP());
  // Alguém pode ter mudado a agenda com este formulário aberto.
  if (!cabeNoCadastro(vigentes)) return "Os horários desta modalidade mudaram na agenda. Recarregue a página.";
  const plano = planejarHorarios(vigentes, novo);
  if (plano.excluir.length) await tx.horarioTurma.deleteMany({ where: { id: { in: plano.excluir } } });
  if (!novo) return null;
  const hora = {
    horaInicio: novo.inicio,
    horaFim: novo.fim,
    quinzenal: novo.frequencia === "QUINZENAL",
    mensal: novo.frequencia === "MENSAL",
    ...(novo.desde && { dataInicio: textoParaData(novo.desde)! }),
  };
  for (const { id, diaSemana } of plano.mudar) await tx.horarioTurma.update({ where: { id }, data: { diaSemana, ...hora } });
  // Dia novo segue os detalhes (vigência, vagas, instrutores) dos que já existem.
  const base = vigentes[0];
  for (const diaSemana of plano.criar) {
    await tx.horarioTurma.create({
      data: {
        turmaId,
        diaSemana,
        ...(base && {
          dataInicio: base.dataInicio,
          dataFim: base.dataFim,
          vagas: base.vagas,
          vagasExperimentais: base.vagasExperimentais,
          instrutores: { connect: base.instrutores.map(({ id }) => ({ id })) },
        }),
        ...hora,
      },
    });
  }
  // O texto antigo do cadastro deixa de valer.
  await tx.turma.update({ where: { id: turmaId }, data: { diasHorario: null } });
  return null;
}

function atualizarTelas() {
  revalidatePath("/agenda", "layout");
  revalidatePath("/turmas", "layout");
  revalidatePath("/aluno", "layout");
  revalidatePath("/matriculas", "layout");
}

export async function criarTurma(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerTurma(form, true);
  if ("erro" in lido) return { erro: lido.erro };
  const f = await lerFoto(form);
  if ("erro" in f) return { erro: f.erro };
  const h = lerHorarios(form);
  if ("erro" in h) return { erro: h.erro };
  const categoria = await lerCategoria(form);
  await db.$transaction(async (tx) => {
    const turma = await tx.turma.create({ data: { ...lido.dados, categoria, ...(f.foto && { foto: { create: f.foto } }) } });
    if (h.valor) await gravarHorarios(tx, turma.id, h.valor);
  });
  atualizarTelas();
  redirect("/turmas");
}

export async function atualizarTurma(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerTurma(form, true);
  if ("erro" in lido) return { erro: lido.erro };
  const f = await lerFoto(form);
  if ("erro" in f) return { erro: f.erro };
  const h = lerHorarios(form);
  if ("erro" in h) return { erro: h.erro };
  const categoria = await lerCategoria(form, id);
  const erro = await db.$transaction(async (tx) => {
    // Os horários vêm primeiro: se houver erro, nada é gravado.
    const problema = h.valor === undefined ? null : await gravarHorarios(tx, id, h.valor);
    if (problema) return problema;
    await tx.turma.update({ where: { id }, data: { ...lido.dados, categoria } });
    if (f.foto) await tx.fotoTurma.upsert({ where: { turmaId: id }, create: { turmaId: id, ...f.foto }, update: f.foto });
    else if (marcado(form, "removerFoto")) await tx.fotoTurma.deleteMany({ where: { turmaId: id } });
    return null;
  });
  if (erro) return { erro };
  atualizarTelas();
  redirect("/turmas");
}

export async function excluirTurma(id: string): Promise<EstadoForm> {
  await exigirAdmin();
  await db.turma.delete({ where: { id } });
  atualizarTelas();
  redirect("/turmas");
}
