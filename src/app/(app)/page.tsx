import Link from "next/link";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { formatarReais } from "@/lib/rateio";
import { veFinanceiro } from "@/lib/token";
import { formatarMes, inicioDoMesSeguinte, mesAtual, mesParaData } from "@/lib/datas";

export default async function InicioPage() {
  const usuario = await exigirUsuario();
  const [alunos, turmas] = await Promise.all([
    db.aluno.count({ where: { ativo: true } }),
    db.turma.count({ where: { ativa: true } }),
  ]);

  let financeiro: { entradas: number; saidas: number; mes: string } | null = null;
  if (veFinanceiro(usuario.papel)) {
    const inicio = mesParaData(mesAtual())!;
    const fim = inicioDoMesSeguinte(inicio);
    const [e, s] = await Promise.all([
      db.entrada.aggregate({ _sum: { valorCentavos: true }, where: { competencia: inicio } }),
      db.saida.aggregate({ _sum: { valorCentavos: true }, where: { data: { gte: inicio, lt: fim } } }),
    ]);
    financeiro = {
      entradas: e._sum.valorCentavos ?? 0,
      saidas: s._sum.valorCentavos ?? 0,
      mes: formatarMes(inicio),
    };
  }

  return (
    <>
      <h1>Olá, {usuario.nome.split(" ")[0]}</h1>
      <div className="grade">
        <Link href="/alunos" className="cartao">
          <div className="numero">{alunos}</div>
          <div className="rotulo">alunos ativos</div>
        </Link>
        <Link href="/turmas" className="cartao">
          <div className="numero">{turmas}</div>
          <div className="rotulo">turmas ativas</div>
        </Link>
        {financeiro && (
          <>
            <Link href="/entradas" className="cartao">
              <div className="numero">{formatarReais(financeiro.entradas)}</div>
              <div className="rotulo">entradas de {financeiro.mes}</div>
            </Link>
            <Link href="/saidas" className="cartao">
              <div className="numero">{formatarReais(financeiro.saidas)}</div>
              <div className="rotulo">saídas de {financeiro.mes}</div>
            </Link>
          </>
        )}
      </div>
    </>
  );
}
