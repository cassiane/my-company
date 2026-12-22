import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { mesAtual, mesParaData } from "@/lib/datas";
import { centavosParaCampo } from "@/lib/dinheiro";
import { hojeSP } from "@/lib/matriculas";
import { exigirFinanceiro } from "@/lib/sessao";
import { Cabecalho, Cartao } from "@/components/ui";
import { renovarMatricula } from "../../actions";
import { RenovacaoForm } from "./RenovacaoForm";

export default async function RenovarPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ mes?: string; comprovante?: string }> }) {
  await exigirFinanceiro();
  const { id } = await params;
  const { mes: mesBusca, comprovante } = await searchParams;
  const mes = mesBusca && mesParaData(mesBusca) ? mesBusca : mesAtual();
  const aluno = await db.aluno.findUnique({
    where: { id },
    select: {
      nome: true,
      turmas: {
        where: { situacao: { not: "CANCELADA" } },
        include: { turma: { select: { nome: true, mensalidadeCentavos: true } } },
        orderBy: { turma: { nome: "asc" } },
      },
      entradas: { where: { competencia: mesParaData(mes)!, renovacaoId: { not: null } }, select: { turmaId: true } },
    },
  });
  if (!aluno) notFound();
  const doAluno = comprovante
    ? await db.comprovanteAluno.findFirst({ where: { id: comprovante, alunoId: id, status: "ENVIADO" }, select: { id: true, arquivoNome: true, observacoes: true } })
    : null;
  const renovadas = new Set(aluno.entradas.map((e) => e.turmaId));

  return (
    <>
      <Cabecalho titulo={`Renovar matrícula: ${aluno.nome}`} />
      <Cartao>
        <RenovacaoForm
          acao={renovarMatricula.bind(null, id)}
          mes={mes}
          hoje={hojeSP()}
          comprovanteAluno={doAluno}
          modalidades={aluno.turmas.map((m) => ({
            id: m.turmaId,
            nome: m.turma.nome,
            situacao: m.situacao,
            valor: centavosParaCampo(m.turma.mensalidadeCentavos),
            jaRenovada: renovadas.has(m.turmaId),
          }))}
        />
      </Cartao>
    </>
  );
}
