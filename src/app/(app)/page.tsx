import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { Indicador } from "@/components/ui";
import { exigirUsuario } from "@/lib/sessao";
import { formatarReais } from "@/lib/rateio";
import { paginaInicial, veFinanceiro } from "@/lib/token";
import { redirect } from "next/navigation";
import { formatarMes, inicioDoMesSeguinte, mesAtual, mesParaData } from "@/lib/datas";

export default async function InicioPage() {
  const usuario = await exigirUsuario();
  // O professor não tem tela inicial: vai direto para a agenda.
  if (!veFinanceiro(usuario.papel)) redirect(paginaInicial(usuario.papel));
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
    financeiro = { entradas: e._sum.valorCentavos ?? 0, saidas: s._sum.valorCentavos ?? 0, mes: formatarMes(inicio) };
  }

  return (
    <>
      <Typography variant="h1" component="h1" sx={{ mb: 2 }}>Olá, {usuario.nome.split(" ")[0]}</Typography>
      <Grid container spacing={2}>
        {financeiro && (
          <>
            <Indicador href="/alunos" valor={alunos} rotulo="alunos ativos" />
            <Indicador href="/turmas" valor={turmas} rotulo="modalidades ativas" />
            <Indicador href="/entradas" valor={formatarReais(financeiro.entradas)} rotulo={`entradas de ${financeiro.mes}`} />
            <Indicador href="/saidas" valor={formatarReais(financeiro.saidas)} rotulo={`saídas de ${financeiro.mes}`} />
          </>
        )}
      </Grid>
    </>
  );
}
