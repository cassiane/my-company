"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { chaveAula, diaBr, lerDia, lerHora } from "@/lib/agenda";
import { jaComecou, podeFazerCheckin, sugerirAluno } from "@/lib/areaAluno";
import { mesParaData, textoParaData } from "@/lib/datas";
import { db } from "@/lib/db";
import { texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { validarComprovante } from "@/lib/matriculas";
import { exigirAluno } from "@/lib/sessao";
import { agoraSP, buscarAula, opcoesExperimental, opcoesReposicao, semExperimental } from "./dados";

/** Toda ação confere se o aluno pertence ao acesso logado. */
async function meuAluno(alunoId: string) {
  const { alunos } = await exigirAluno();
  return alunos.find((a) => a.id === alunoId) ?? null;
}

async function minhaReposicao(id: string) {
  const { alunos } = await exigirAluno();
  return db.reposicao.findFirst({ where: { id, alunoId: { in: alunos.map((a) => a.id) } }, include: { destino: true } });
}

function atualizarTelas() {
  revalidatePath("/aluno", "layout");
  revalidatePath("/agenda", "layout");
}

const paraDia = (d: Date) => d.toISOString().slice(0, 10);

async function lerMinhaAula(alunoId: string, turmaId: string, dia: string, hora: string) {
  const aluno = await meuAluno(alunoId);
  const d = lerDia(dia);
  const h = lerHora(hora);
  return aluno && d && h ? buscarAula(aluno, turmaId, d, h) : null;
}

/** O aluno avisa que está na aula. A presença continua sendo confirmada pelo professor. */
export async function fazerCheckin(alunoId: string, turmaId: string, dia: string, hora: string): Promise<EstadoForm> {
  const aula = await lerMinhaAula(alunoId, turmaId, dia, hora);
  if (!aula || aula.remarcada) return { erro: "Você não está nesta aula." };
  if (!podeFazerCheckin(aula, agoraSP())) return { erro: "O check-in abre 1 hora antes da aula e fecha quando ela termina." };
  const chave = { turmaId, data: textoParaData(aula.dia)!, hora: aula.hora, alunoId };
  await db.presenca.upsert({
    where: { turmaId_data_hora_alunoId: chave },
    create: { ...chave, checkinEm: new Date() },
    update: { checkinEm: new Date() },
  });
  atualizarTelas();
  return undefined;
}

/** O aluno avisa que não vai à aula e ganha o direito de repor no mesmo mês. */
export async function remarcarAula(alunoId: string, turmaId: string, dia: string, hora: string): Promise<EstadoForm> {
  const aula = await lerMinhaAula(alunoId, turmaId, dia, hora);
  if (!aula) return { erro: "Você não está nesta aula." };
  if (aula.remarcada) redirect(`/aluno/repor/${aula.remarcada.id}`);
  if (aula.avulsa) return { erro: "Esta aula não pode ser remarcada por aqui. Fale com a escola." };
  if (jaComecou(aula, agoraSP())) return { erro: "A aula já começou e não pode mais ser remarcada." };
  if (aula.checkin || aula.presente !== null) return { erro: "Você já fez check-in nesta aula." };
  if (!aula.podeRemarcar) return { erro: "Não há outro horário para repor esta aula. Fale com a escola." };
  const chave = { alunoId, turmaId, data: textoParaData(aula.dia)!, hora: aula.hora };
  const r = await db.reposicao.upsert({ where: { alunoId_turmaId_data_hora: chave }, create: chave, update: {} });
  atualizarTelas();
  redirect(`/aluno/repor/${r.id}`);
}

/** Escolhe (ou troca) a aula em que vai repor: da mesma modalidade ou da mesma categoria. */
export async function escolherReposicao(id: string, turmaId: string, dia: string, hora: string): Promise<EstadoForm> {
  const r = await minhaReposicao(id);
  const d = lerDia(dia);
  const h = lerHora(hora);
  if (!r || !d || !h) return { erro: "Reposição não encontrada." };
  const origem = { turmaId: r.turmaId, dia: paraDia(r.data), hora: r.hora };

  const erro = await db.$transaction(async (tx) => {
    // Uma gravação por vez por reposição e por aula: evita passar do número de vagas.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`reposicao|${id}`}))`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`aula|${chaveAula(turmaId, d, h)}`}))`;
    const [opcao] = await opcoesReposicao(r.alunoId, origem, { turmaId, dia: d, hora: h }, tx);
    if (!opcao) return "Esta aula não está mais disponível. Escolha outra do mesmo mês.";
    const atual = await tx.presenca.findUnique({ where: { reposicaoId: id } });
    if (atual) {
      if (atual.presente !== null || jaComecou({ dia: paraDia(atual.data), hora: atual.hora }, agoraSP())) {
        return "A aula de reposição já aconteceu e não pode mais ser trocada.";
      }
      await tx.presenca.delete({ where: { id: atual.id } });
    }
    await tx.presenca.create({ data: { turmaId, data: textoParaData(d)!, hora: h, alunoId: r.alunoId, avulso: true, reposicaoId: id } });
    return null;
  });
  if (erro) return { erro };
  atualizarTelas();
  redirect("/aluno/aulas?ok=reposicao");
}

/** Desiste de remarcar: volta para a aula original, se ela ainda não começou. */
export async function desfazerRemarcacao(id: string): Promise<EstadoForm> {
  const r = await minhaReposicao(id);
  if (!r) return { erro: "Reposição não encontrada." };
  const agora = agoraSP();
  if (jaComecou({ dia: paraDia(r.data), hora: r.hora }, agora)) return { erro: "A aula original já começou." };
  if (r.destino && (r.destino.presente !== null || jaComecou({ dia: paraDia(r.destino.data), hora: r.destino.hora }, agora))) {
    return { erro: "A aula de reposição já aconteceu." };
  }
  await db.$transaction([db.presenca.deleteMany({ where: { reposicaoId: id } }), db.reposicao.delete({ where: { id } })]);
  atualizarTelas();
  redirect("/aluno/aulas?ok=desfeita");
}

/**
 * Marca a aula experimental, sem aprovação: já aparece na agenda do professor. Quem se
 * registrou e ainda não foi liberado também pode; o cadastro de aluno é criado aqui.
 */
export async function marcarExperimental(alunoId: string | null, turmaId: string, dia: string, hora: string): Promise<EstadoForm> {
  const { usuarioId, alunos } = await exigirAluno();
  const d = lerDia(dia);
  const h = lerHora(hora);
  if (!d || !h) return { erro: "Escolha a data e o horário." };
  if (alunos.length ? !alunos.some((a) => a.id === alunoId) : alunoId) return { erro: "Escolha o aluno." };

  const erro = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`experimental|${usuarioId}`}))`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`aula|${chaveAula(turmaId, d, h)}`}))`;
    const [opcao] = await opcoesExperimental(turmaId, { dia: d, hora: h }, tx);
    if (!opcao) return "Esta aula não está mais disponível. Escolha outra data.";
    let id = alunoId;
    if (!id) {
      const usuario = await tx.usuario.findUniqueOrThrow({ where: { id: usuarioId }, include: { alunos: { select: { id: true } } } });
      if (usuario.alunos.length) return "Seu acesso acabou de ser liberado. Recarregue a página.";
      // Pode já ser aluno da escola: quem liga ao cadastro certo é a equipe.
      const livres = await tx.aluno.findMany({ where: { ativo: true }, select: { nome: true, email: true, telefone: true } });
      if (sugerirAluno(usuario, livres)) return "A escola precisa liberar o seu registro antes. Fale com a escola.";
      const novo = await tx.aluno.create({
        data: {
          nome: usuario.nome,
          email: usuario.email,
          telefone: usuario.telefone,
          dataNascimento: usuario.dataNascimento,
          usuarioId,
          observacoes: `Aula experimental de ${opcao.turmaNome} em ${diaBr(d)} (marcada pelo app)`,
        },
      });
      id = novo.id;
    }
    if ((await semExperimental(id, tx)).has(turmaId)) return "Você já fez ou já marcou aula experimental desta modalidade.";
    const chave = { turmaId, data: textoParaData(d)!, hora: h, alunoId: id };
    if (await tx.presenca.findUnique({ where: { turmaId_data_hora_alunoId: chave } })) return "Você já está nesta aula.";
    const turma = await tx.turma.findUniqueOrThrow({ where: { id: turmaId }, select: { experimentalCentavos: true } });
    await tx.presenca.create({ data: { ...chave, avulso: true, experimental: true, valorCentavos: turma.experimentalCentavos, agendadaEm: new Date() } });
    return null;
  });
  if (erro) return { erro };
  atualizarTelas();
  revalidatePath("/alunos", "layout");
  redirect("/aluno?ok=experimental");
}

/** Desmarca a aula experimental que ainda não começou. */
export async function cancelarExperimental(id: string): Promise<EstadoForm> {
  const { alunos } = await exigirAluno();
  const p = await db.presenca.findFirst({ where: { id, agendadaEm: { not: null }, alunoId: { in: alunos.map((a) => a.id) } } });
  if (!p) return { erro: "Aula não encontrada." };
  if (p.presente !== null || jaComecou({ dia: paraDia(p.data), hora: p.hora }, agoraSP())) return { erro: "A aula já começou e não pode mais ser desmarcada." };
  await db.presenca.delete({ where: { id } });
  atualizarTelas();
  return undefined;
}

/** Comprovantes sem conferência que um aluno pode ter ao mesmo tempo. */
const MAXIMO_AGUARDANDO = 5;

export async function enviarComprovante(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const aluno = await meuAluno(texto(form, "alunoId"));
  if (!aluno) return { erro: "Escolha o aluno." };
  const competencia = mesParaData(texto(form, "competencia"));
  if (!competencia) return { erro: "Informe o mês pago." };
  const arquivo = form.get("comprovante");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Anexe o comprovante (PDF ou foto)." };
  const erro = validarComprovante(arquivo);
  if (erro) return { erro };
  if ((await db.comprovanteAluno.count({ where: { alunoId: aluno.id, status: "ENVIADO" } })) >= MAXIMO_AGUARDANDO) {
    return { erro: "Já há comprovantes aguardando conferência. Espere a escola conferir ou exclua um deles." };
  }
  await db.comprovanteAluno.create({
    data: {
      alunoId: aluno.id,
      competencia,
      observacoes: textoOuNulo(form, "observacoes"),
      arquivoNome: arquivo.name.slice(0, 200),
      arquivoTipo: arquivo.type,
      arquivo: new Uint8Array(await arquivo.arrayBuffer()),
    },
  });
  revalidatePath("/aluno", "layout");
  revalidatePath("/matriculas", "layout");
  redirect("/aluno/comprovantes?ok=1");
}

/** O aluno só apaga o comprovante que a equipe ainda não conferiu. */
export async function excluirComprovante(id: string): Promise<EstadoForm> {
  const { alunos } = await exigirAluno();
  const { count } = await db.comprovanteAluno.deleteMany({
    where: { id, status: "ENVIADO", alunoId: { in: alunos.map((a) => a.id) } },
  });
  if (count === 0) return { erro: "Este comprovante já foi conferido pela escola." };
  revalidatePath("/matriculas", "layout");
  revalidatePath("/aluno", "layout");
  return undefined;
}
