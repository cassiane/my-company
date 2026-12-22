import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Add from "@mui/icons-material/Add";
import CheckCircle from "@mui/icons-material/CheckCircle";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatarMes, mesAtual, mesParaData } from "@/lib/datas";
import { DIA_LIMITE_RENOVACAO, SITUACOES, estadoRenovacao, hojeSP, type EstadoRenovacao } from "@/lib/matriculas";
import { pausarNaoRenovadas } from "@/lib/pausaMatriculas";
import { exigirFinanceiro } from "@/lib/sessao";
import { CampoMes } from "@/components/CampoMes";
import { SeloBeta } from "@/components/SeloBeta";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto } from "@/components/ui";

const RESUMO: Record<Exclude<EstadoRenovacao, "nao_se_aplica">, { nome: string; cor: "success" | "info" | "error" | "warning" }> = {
  renovada: { nome: "Renovada", cor: "success" },
  pendente: { nome: "Pendente", cor: "info" },
  atrasada: { nome: "Não renovada", cor: "error" },
};

export default async function MatriculasPage({ searchParams }: { searchParams: Promise<{ mes?: string; busca?: string }> }) {
  await exigirFinanceiro();
  await pausarNaoRenovadas();
  const { mes: mesBusca, busca = "" } = await searchParams;
  const mes = mesBusca && mesParaData(mesBusca) ? mesBusca : mesAtual();
  const competencia = mesParaData(mes)!;
  const hoje = hojeSP();

  const where: Prisma.AlunoWhereInput = { turmas: { some: {} } };
  if (busca) where.nome = { contains: busca, mode: "insensitive" };
  const comprovantes = await db.comprovanteAluno.count({ where: { status: "ENVIADO" } });
  const alunos = await db.aluno.findMany({
    where,
    orderBy: { nome: "asc" },
    select: {
      id: true,
      nome: true,
      ativo: true,
      turmas: { include: { turma: { select: { nome: true } } }, orderBy: { turma: { nome: "asc" } } },
      entradas: { where: { competencia, renovacaoId: { not: null } }, select: { turmaId: true } },
    },
  });

  const contagem = { renovada: 0, pendente: 0, atrasada: 0 };
  const linhas = alunos.map((a) => {
    const renovadas = new Set(a.entradas.map((e) => e.turmaId));
    const estados = a.turmas.map((m) => estadoRenovacao(m, renovadas.has(m.turmaId), mes, hoje));
    const aplicaveis = estados.filter((e) => e !== "nao_se_aplica");
    const resumo: Exclude<EstadoRenovacao, "nao_se_aplica"> | null = aplicaveis.length === 0
      ? null
      : aplicaveis.every((e) => e === "renovada")
        ? "renovada"
        : aplicaveis.includes("atrasada") ? "atrasada" : "pendente";
    if (resumo) contagem[resumo]++;
    return [
      <LinkTexto key="a" href={`/matriculas/aluno/${a.id}`}>{a.nome}</LinkTexto>,
      <Stack key="m" direction="row" sx={{ flexWrap: "wrap", gap: 0.5 }}>
        {a.turmas.map((m) => {
          const s = SITUACOES.find((x) => x.valor === m.situacao)!;
          return (
            <Chip
              key={m.turmaId}
              size="small"
              variant="outlined"
              color={s.cor}
              icon={renovadas.has(m.turmaId) ? <CheckCircle /> : undefined}
              label={m.situacao === "ATIVA" ? m.turma.nome : `${m.turma.nome} · ${s.nome.toLowerCase()}`}
            />
          );
        })}
      </Stack>,
      resumo
        ? <Chip key="r" size="small" color={RESUMO[resumo].cor} label={RESUMO[resumo].nome} />
        : "—",
      resumo && resumo !== "renovada"
        ? <BotaoLink key="b" size="small" variant="outlined" href={`/matriculas/renovar/${a.id}?mes=${mes}`}>Renovar</BotaoLink>
        : null,
    ];
  });

  return (
    <>
      <Cabecalho titulo={<>Matrículas <SeloBeta novidade="matriculas" /></>}>
        <BotaoLink href="/matriculas/comprovantes" variant="outlined">Comprovantes{comprovantes > 0 && ` (${comprovantes})`}</BotaoLink>
        <BotaoLink href="/matriculas/nova" startIcon={<Add />}>Nova matrícula</BotaoLink>
      </Cabecalho>
      <Paper component="form" sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-end" } }}>
          <CampoMes name="mes" rotulo="Mês da renovação" valorInicial={mes} />
          <TextField id="busca" name="busca" label="Aluno" defaultValue={busca} placeholder="Pesquisar pelo nome" sx={{ maxWidth: { sm: 280 } }} />
          <Button type="submit" variant="outlined">Filtrar</Button>
        </Stack>
      </Paper>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {formatarMes(competencia)}: {contagem.renovada} renovada(s), {contagem.pendente} pendente(s), {contagem.atrasada} não renovada(s).
        A renovação vai do dia 1 ao dia {DIA_LIMITE_RENOVACAO}; depois disso a matrícula não renovada fica pausada.
      </Typography>
      <Tabela
        colunas={[
          { titulo: "Aluno" },
          { titulo: "Modalidades" },
          { titulo: "Renovação" },
          { titulo: "", direita: true },
        ]}
        vazio="Nenhuma matrícula encontrada."
        linhas={linhas}
      />
    </>
  );
}
