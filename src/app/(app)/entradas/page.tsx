import Link from "next/link";
import { db } from "@/lib/db";
import { formatarData, formatarMes, mesAtual, mesParaData } from "@/lib/datas";
import { nomeFormaPagamento } from "@/lib/pagamento";
import { formatarReais } from "@/lib/rateio";
import { exigirFinanceiro } from "@/lib/sessao";
import { FiltroMes } from "@/components/FiltroMes";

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
      <div className="cabecalho">
        <h1>Entradas (mensalidades)</h1>
        <Link href={`/entradas/novo?mes=${mes}`} className="botao">Nova mensalidade</Link>
      </div>
      <FiltroMes mes={mes} rotulo="Mês de referência" />
      <div className="tabela-rolavel">
        <table>
          <thead>
            <tr><th>Aluno</th><th>Turma</th><th>Pago em</th><th>Forma</th><th className="valor">Valor</th></tr>
          </thead>
          <tbody>
            {entradas.length === 0 && (
              <tr><td colSpan={5} className="vazio">Nenhuma mensalidade de {formatarMes(competencia)}.</td></tr>
            )}
            {entradas.map((e) => (
              <tr key={e.id}>
                <td><Link href={`/entradas/${e.id}`}>{e.aluno.nome}</Link></td>
                <td>{e.turma?.nome}</td>
                <td>{formatarData(e.dataPagamento)}</td>
                <td>{nomeFormaPagamento(e.formaPagamento)}</td>
                <td className="valor">{formatarReais(e.valorCentavos)}</td>
              </tr>
            ))}
          </tbody>
          {entradas.length > 0 && (
            <tfoot>
              <tr><td colSpan={4}>Total de {formatarMes(competencia)} ({entradas.length})</td><td className="valor">{formatarReais(total)}</td></tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  );
}
