import Add from "@mui/icons-material/Add";
import { db } from "@/lib/db";
import { formatarData, formatarMes, inicioDoMesSeguinte, mesAtual, mesParaData } from "@/lib/datas";
import { nomeFormaPagamento } from "@/lib/pagamento";
import { formatarReais } from "@/lib/rateio";
import { exigirFinanceiro } from "@/lib/sessao";
import { FiltroMes } from "@/components/FiltroMes";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto } from "@/components/ui";

export default async function SaidasPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await exigirFinanceiro();
  const { mes: mesBusca } = await searchParams;
  const mes = mesBusca && mesParaData(mesBusca) ? mesBusca : mesAtual();
  const inicio = mesParaData(mes)!;

  const saidas = await db.saida.findMany({
    where: { data: { gte: inicio, lt: inicioDoMesSeguinte(inicio) } },
    orderBy: [{ data: "asc" }, { descricao: "asc" }],
  });
  const total = saidas.reduce((s, e) => s + e.valorCentavos, 0);

  return (
    <>
      <Cabecalho titulo="Saídas (despesas)">
        <BotaoLink href={`/saidas/novo?mes=${mes}`} startIcon={<Add />}>Nova despesa</BotaoLink>
      </Cabecalho>
      <FiltroMes mes={mes} rotulo="Mês" />
      <Tabela
        colunas={[
          { titulo: "Data" },
          { titulo: "Descrição" },
          { titulo: "Categoria", esconderNoCelular: true },
          { titulo: "Forma", esconderNoCelular: true },
          { titulo: "Valor", direita: true },
        ]}
        vazio={`Nenhuma despesa em ${formatarMes(inicio)}.`}
        linhas={saidas.map((s) => [
          formatarData(s.data),
          <LinkTexto key="d" href={`/saidas/${s.id}`}>{s.descricao}</LinkTexto>,
          s.categoria,
          nomeFormaPagamento(s.formaPagamento),
          formatarReais(s.valorCentavos),
        ])}
        rodape={[`Total (${saidas.length})`, "", "", "", formatarReais(total)]}
      />
    </>
  );
}
