import { notFound } from "next/navigation";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { SituacaoMatricula as Situacao } from "@prisma/client";
import Add from "@mui/icons-material/Add";
import Autorenew from "@mui/icons-material/Autorenew";
import { db } from "@/lib/db";
import { formatarData, formatarMes, mesAtual } from "@/lib/datas";
import { DIAS_CURTOS } from "@/lib/agenda";
import { DESCONTO_PERCENTUAL, camposPreco, cobraPorVezes, itemMensalidade, mensalidadeDoAluno } from "@/lib/mensalidade";
import { frequentaHorario, hojeSP } from "@/lib/matriculas";
import { nomeFormaPagamento } from "@/lib/pagamento";
import { pausarNaoRenovadas } from "@/lib/pausaMatriculas";
import { formatarReais } from "@/lib/rateio";
import { exigirFinanceiro } from "@/lib/sessao";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, Vazio } from "@/components/ui";
import { definirHorarios, excluirMatricula, excluirRenovacao } from "../../actions";
import { HorariosMatricula } from "../../HorariosMatricula";
import { SituacaoMatricula } from "../../SituacaoMatricula";

const textoHorario = (h: { diaSemana: number; horaInicio: string }) => `${DIAS_CURTOS[h.diaSemana]} ${h.horaInicio}`;

type Matricula = Parameters<typeof itemMensalidade>[0] & { situacao: Situacao; turma: { nome: string } };

/** Valor da matrícula, contando junto as outras matrículas ativas. */
function textoMensalidade(m: Matricula, todas: Matricula[]) {
  const item = itemMensalidade(m, hojeSP());
  const { valorCentavos, vezes, cheioCentavos, aulasDesconto, descontoCentavos } = mensalidadeDoAluno(item, todas.filter((x) => x.situacao === "ATIVA").map((x) => itemMensalidade(x, hojeSP())));
  const onde = m.turma.categoria ?? m.turma.nome;
  const naSemana = vezes ? `${vezes}x na semana em ${onde}` : "";
  if (valorCentavos !== null) {
    const detalhes = [
      valorCentavos + descontoCentavos !== cheioCentavos && `parte de ${formatarReais(cheioCentavos!)}`,
      naSemana,
      aulasDesconto && `já com ${DESCONTO_PERCENTUAL}% de desconto por ${aulasDesconto} aulas na semana`,
    ].filter(Boolean);
    return ` · mensalidade ${formatarReais(valorCentavos)}${detalhes.length ? ` (${detalhes.join(", ")})` : ""}`;
  }
  if (!cobraPorVezes(m.turma)) return "";
  return vezes ? ` · mensalidade sem valor cadastrado (${naSemana})` : ` · mensalidade a definir: marque os horários do aluno em ${onde}`;
}

export default async function MatriculasDoAlunoPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  await pausarNaoRenovadas();
  const { id } = await params;
  const aluno = await db.aluno.findUnique({
    where: { id },
    select: {
      id: true,
      nome: true,
      turmas: { include: { horarios: { select: { horarioId: true } }, turma: { select: { nome: true, categoria: true, ...camposPreco, horarios: { orderBy: [{ diaSemana: "asc" }, { horaInicio: "asc" }] } } } }, orderBy: { turma: { nome: "asc" } } },
      renovacoes: {
        orderBy: [{ competencia: "desc" }, { criadoEm: "desc" }],
        select: {
          id: true,
          competencia: true,
          dataPagamento: true,
          formaPagamento: true,
          comprovanteNome: true,
          entradas: { select: { valorCentavos: true, turma: { select: { nome: true } } } },
        },
      },
    },
  });
  if (!aluno) notFound();
  const podeRenovar = aluno.turmas.some((m) => m.situacao !== "CANCELADA");

  return (
    <>
      <Cabecalho titulo={aluno.nome}>
        <BotaoLink href={`/matriculas/nova?aluno=${id}`} variant="outlined" startIcon={<Add />}>Nova matrícula</BotaoLink>
        {podeRenovar && <BotaoLink href={`/matriculas/renovar/${id}?mes=${mesAtual()}`} startIcon={<Autorenew />}>Renovar</BotaoLink>}
      </Cabecalho>

      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>Modalidades</Typography>
      <Paper sx={{ mb: 3 }}>
        {aluno.turmas.length === 0 ? (
          <Vazio>Nenhuma matrícula.</Vazio>
        ) : (
          <Stack divider={<Divider flexItem />}>
            {aluno.turmas.map((m) => (
              <Stack
                key={m.turmaId}
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                sx={{ p: 2, alignItems: { sm: "center" }, justifyContent: "space-between" }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{m.turma.nome}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Desde {formatarData(m.dataInicio)}
                    {textoMensalidade(m, aluno.turmas)}
                  </Typography>
                  {m.turma.horarios.length > 1 && (
                    <Typography variant="body2" color="text.secondary">
                      Horários: {m.horarios.length === 0 ? "todos (marque os do aluno para liberar a remarcação)" : m.turma.horarios.filter((h) => frequentaHorario(m.horarios, h.id)).map(textoHorario).join(", ")}
                    </Typography>
                  )}
                </Box>
                <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                  {m.turma.horarios.length > 1 && (
                    <HorariosMatricula
                      modalidade={m.turma.nome}
                      acao={definirHorarios.bind(null, id, m.turmaId)}
                      horarios={m.turma.horarios.map((h) => ({ id: h.id, texto: textoHorario(h), frequenta: frequentaHorario(m.horarios, h.id) }))}
                    />
                  )}
                  <SituacaoMatricula alunoId={id} turmaId={m.turmaId} situacao={m.situacao} />
                  <BotaoExcluir
                    acao={excluirMatricula.bind(null, id, m.turmaId)}
                    pergunta={`Apagar a matrícula em ${m.turma.nome}? Use só para corrigir um engano; para encerrar, prefira "Cancelada". As mensalidades já lançadas continuam.`}
                  />
                </Stack>
              </Stack>
            ))}
          </Stack>
        )}
      </Paper>

      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>Renovações</Typography>
      <Tabela
        colunas={[
          { titulo: "Mês" },
          { titulo: "Modalidades", esconderNoCelular: true },
          { titulo: "Pago em", esconderNoCelular: true },
          { titulo: "Forma", esconderNoCelular: true },
          { titulo: "Comprovante" },
          { titulo: "Valor", direita: true },
          { titulo: "", direita: true },
        ]}
        vazio="Nenhuma renovação registrada."
        linhas={aluno.renovacoes.map((r) => [
          formatarMes(r.competencia),
          r.entradas.map((e) => e.turma?.nome).join(", "),
          formatarData(r.dataPagamento),
          nomeFormaPagamento(r.formaPagamento),
          r.comprovanteNome ? (
            <MuiLink key="c" href={`/matriculas/comprovante/${r.id}`} target="_blank" rel="noopener" underline="hover">Abrir</MuiLink>
          ) : "—",
          formatarReais(r.entradas.reduce((s, e) => s + e.valorCentavos, 0)),
          <BotaoExcluir
            key="x"
            acao={excluirRenovacao.bind(null, r.id)}
            pergunta={`Desfazer a renovação de ${formatarMes(r.competencia)}? As mensalidades geradas por ela também serão apagadas.`}
          />,
        ])}
      />
    </>
  );
}
