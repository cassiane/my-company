import Link from "next/link";
import { db } from "@/lib/db";
import { formatarData, formatarMes, inicioDoMesSeguinte, mesAtual, mesParaData } from "@/lib/datas";
import { nomeFormaPagamento } from "@/lib/pagamento";
import { formatarReais } from "@/lib/rateio";
import { exigirFinanceiro } from "@/lib/sessao";
import { FiltroMes } from "@/components/FiltroMes";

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
      <div className="cabecalho">
        <h1>Saídas (despesas)</h1>
        <Link href={`/saidas/novo?mes=${mes}`} className="botao">Nova despesa</Link>
      </div>
      <FiltroMes mes={mes} rotulo="Mês" />
      <div className="tabela-rolavel">
        <table>
          <thead>
            <tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Forma</th><th className="valor">Valor</th></tr>
          </thead>
          <tbody>
            {saidas.length === 0 && (
              <tr><td colSpan={5} className="vazio">Nenhuma despesa em {formatarMes(inicio)}.</td></tr>
            )}
            {saidas.map((s) => (
              <tr key={s.id}>
                <td>{formatarData(s.data)}</td>
                <td><Link href={`/saidas/${s.id}`}>{s.descricao}</Link></td>
                <td>{s.categoria}</td>
                <td>{nomeFormaPagamento(s.formaPagamento)}</td>
                <td className="valor">{formatarReais(s.valorCentavos)}</td>
              </tr>
            ))}
          </tbody>
          {saidas.length > 0 && (
            <tfoot>
              <tr><td colSpan={4}>Total de {formatarMes(inicio)} ({saidas.length})</td><td className="valor">{formatarReais(total)}</td></tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  );
}
