import { notFound } from "next/navigation";
import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { dataParaMes, formatarData, formatarMes } from "@/lib/datas";
import { centavosParaCampo } from "@/lib/dinheiro";
import { nomeFormaPagamento } from "@/lib/pagamento";
import { formatarReais } from "@/lib/rateio";
import { exigirFinanceiro } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { BotaoLink, Cabecalho, Cartao } from "@/components/ui";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { EntradaCampos } from "../EntradaCampos";
import { atualizarEntrada, excluirEntrada } from "../actions";

export default async function EditarEntradaPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  const { id } = await params;
  const entrada = await db.entrada.findUnique({
    where: { id },
    include: { aluno: { select: { nome: true } }, turma: { select: { nome: true } }, presenca: { select: { particular: true } } },
  });
  if (!entrada) notFound();

  // Mensalidade de matrícula ou aula experimental/particular: só leitura aqui.
  if (entrada.renovacaoId || entrada.presenca) {
    const daMatricula = Boolean(entrada.renovacaoId);
    const nomeAula = entrada.presenca?.particular ? "Aula particular" : "Aula experimental";
    return (
      <>
        <Cabecalho titulo={daMatricula ? "Mensalidade" : nomeAula}>
          {daMatricula && entrada.alunoId && <BotaoLink href={`/matriculas/aluno/${entrada.alunoId}`}>Ver matrícula</BotaoLink>}
        </Cabecalho>
        <Cartao>
          <Stack spacing={1}>
            <Alert severity="info">
              {daMatricula
                ? "Esta mensalidade veio da renovação da matrícula. Para corrigir, desfaça a renovação na tela Matrículas."
                : `Esta entrada veio de uma ${nomeAula.toLowerCase()} registrada na chamada. Para desfazer, tire o aluno da aula na agenda.`}
            </Alert>
            <Typography><b>Aluno:</b> {entrada.aluno?.nome ?? "—"}</Typography>
            <Typography><b>Modalidade:</b> {entrada.turma?.nome ?? "—"}</Typography>
            <Typography><b>Mês de referência:</b> {formatarMes(entrada.competencia)}</Typography>
            {entrada.dataPagamento && <Typography><b>Pago em:</b> {formatarData(entrada.dataPagamento)}</Typography>}
            {entrada.formaPagamento && <Typography><b>Forma:</b> {nomeFormaPagamento(entrada.formaPagamento)}</Typography>}
            <Typography><b>Valor:</b> {formatarReais(entrada.valorCentavos)}</Typography>
            {entrada.observacoes && <Typography><b>Observações:</b> {entrada.observacoes}</Typography>}
          </Stack>
        </Cartao>
      </>
    );
  }

  return (
    <>
      <Cabecalho titulo="Editar entrada">
        <BotaoExcluir acao={excluirEntrada.bind(null, id)} pergunta="Excluir esta entrada?" />
      </Cabecalho>
      <Cartao>
        <Formulario acao={atualizarEntrada.bind(null, id)}>
          <EntradaCampos
            inicial={{
              // Entradas antigas (mensalidades lançadas à mão) não têm título: usa o aluno.
              titulo: entrada.titulo ?? (entrada.aluno ? `Mensalidade ${entrada.aluno.nome}${entrada.turma ? ` (${entrada.turma.nome})` : ""}` : ""),
              competencia: dataParaMes(entrada.competencia),
              valor: centavosParaCampo(entrada.valorCentavos),
              observacoes: entrada.observacoes ?? "",
            }}
          />
        </Formulario>
      </Cartao>
    </>
  );
}
