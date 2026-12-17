import Add from "@mui/icons-material/Add";
import { db } from "@/lib/db";
import { formatarData, formatarMes, mesAtual, mesParaData } from "@/lib/datas";
import { nomeFormaPagamento } from "@/lib/pagamento";
import { formatarReais } from "@/lib/rateio";
import { exigirFinanceiro } from "@/lib/sessao";
import { FiltroMes } from "@/components/FiltroMes";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto } from "@/components/ui";

export default async function EntradasPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await exigirFinanceiro();
  const { mes: mesBusca } = await searchParams;
  const mes = mesBusca && mesParaData(mesBusca) ? mesBusca : mesAtual();
  const competencia = mesParaData(mes)!;

  const entradas = await db.entrada.findMany({
    where: { competencia },
    orderBy: [{ aluno: { nome: "asc" } }],
    include: { aluno: { select: { nome: true } }, turma: { select: { nome: true } } },
  });
  const total = entradas.reduce((s, e) => s + e.valorCentavos, 0);

  return (
    <>
      <Cabecalho titulo="Entradas (mensalidades)">
        <BotaoLink href={`/entradas/novo?mes=${mes}`} startIcon={<Add />}>Nova mensalidade</BotaoLink>
      </Cabecalho>
      <FiltroMes mes={mes} rotulo="Mês de referência" />
      <Tabela
        colunas={[
          { titulo: "Aluno" },
          { titulo: "Modalidade", esconderNoCelular: true },
          { titulo: "Pago em", esconderNoCelular: true },
          { titulo: "Forma", esconderNoCelular: true },
          { titulo: "Valor", direita: true },
        ]}
        vazio={`Nenhuma mensalidade de ${formatarMes(competencia)}.`}
        linhas={entradas.map((e) => [
          <LinkTexto key="a" href={`/entradas/${e.id}`}>{e.aluno.nome}</LinkTexto>,
          e.turma?.nome,
          formatarData(e.dataPagamento),
          nomeFormaPagamento(e.formaPagamento),
          formatarReais(e.valorCentavos),
        ])}
        rodape={[`Total (${entradas.length})`, "", "", "", formatarReais(total)]}
      />
    </>
  );
}
