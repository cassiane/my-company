import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { BotaoLink, Indicador } from "@/components/ui";
import { exigirUsuario } from "@/lib/sessao";
import { contarPedidosDeSenha } from "@/lib/recuperacao";
import { formatarReais } from "@/lib/rateio";
import { paginaInicial, veFinanceiro } from "@/lib/token";
import { redirect } from "next/navigation";
import { formatarMes, inicioDoMesSeguinte, mesAtual, mesParaData } from "@/lib/datas";
import { InicioProfessor } from "./InicioProfessor";

export default async function InicioPage() {
  const usuario = await exigirUsuario();
  if (usuario.papel === "PROFESSOR") return <InicioProfessor usuario={usuario} />;
  if (!veFinanceiro(usuario.papel)) redirect(paginaInicial(usuario.papel));
  const [alunos, turmas, registros, comprovantes, senhasEquipe, senhasAlunos] = await Promise.all([
    db.aluno.count({ where: { ativo: true } }),
    db.turma.count({ where: { ativa: true } }),
    db.usuario.count({ where: { papel: "ALUNO", alunos: { none: {} } } }),
    db.comprovanteAluno.count({ where: { status: "ENVIADO" } }),
    // Só a administração cuida das senhas da equipe.
    usuario.papel === "ADMIN" ? contarPedidosDeSenha({ papel: { not: "ALUNO" } }) : 0,
    contarPedidosDeSenha({ papel: "ALUNO" }),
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
      <Stack spacing={1} sx={{ mb: registros + comprovantes + senhasEquipe + senhasAlunos > 0 ? 2 : 0 }}>
        {registros > 0 && (
          <Alert severity="info" action={<BotaoLink href="/alunos/acessos" size="small" variant="text" color="inherit">Ver</BotaoLink>}>
            {registros} registro(s) de aluno aguardando liberação
          </Alert>
        )}
        {comprovantes > 0 && (
          <Alert severity="info" action={<BotaoLink href="/matriculas/comprovantes" size="small" variant="text" color="inherit">Ver</BotaoLink>}>
            {comprovantes} comprovante(s) de aluno para conferir
          </Alert>
        )}
        {senhasAlunos > 0 && (
          <Alert severity="info" action={<BotaoLink href="/alunos/acessos" size="small" variant="text" color="inherit">Ver</BotaoLink>}>
            {senhasAlunos} aluno(s) pediram nova senha
          </Alert>
        )}
        {senhasEquipe > 0 && (
          <Alert severity="info" action={<BotaoLink href="/usuarios" size="small" variant="text" color="inherit">Ver</BotaoLink>}>
            {senhasEquipe} pessoa(s) da equipe pediram nova senha
          </Alert>
        )}
      </Stack>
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
