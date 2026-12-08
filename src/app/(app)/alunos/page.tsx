import type { Prisma } from "@prisma/client";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Add from "@mui/icons-material/Add";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto, Situacao } from "@/components/ui";

export default async function AlunosPage({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string; turma?: string; situacao?: string }>;
}) {
  await exigirUsuario();
  const { busca = "", turma = "", situacao = "ativos" } = await searchParams;

  const where: Prisma.AlunoWhereInput = {};
  if (busca) where.nome = { contains: busca, mode: "insensitive" };
  if (turma) where.turmas = { some: { turmaId: turma } };
  if (situacao === "ativos") where.ativo = true;
  if (situacao === "inativos") where.ativo = false;

  const [alunos, turmas] = await Promise.all([
    db.aluno.findMany({
      where,
      orderBy: { nome: "asc" },
      include: { turmas: { include: { turma: { select: { nome: true } } } } },
    }),
    db.turma.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);

  return (
    <>
      <Cabecalho titulo="Alunos">
        <BotaoLink href="/alunos/novo" startIcon={<Add />}>Novo aluno</BotaoLink>
      </Cabecalho>
      <Paper component="form" sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} sx={{ alignItems: "center" }}>
          <Grid size={{ xs: 12, md: 5 }}>
            <TextField id="busca" name="busca" type="search" label="Buscar por nome" defaultValue={busca} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField select id="turma" name="turma" label="Turma" defaultValue={turma}>
              <MenuItem value="">Todas</MenuItem>
              {turmas.map((t) => <MenuItem key={t.id} value={t.id}>{t.nome}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField select id="situacao" name="situacao" label="Situação" defaultValue={situacao}>
              <MenuItem value="ativos">Ativos</MenuItem>
              <MenuItem value="inativos">Inativos</MenuItem>
              <MenuItem value="todos">Todos</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 2 }}>
            <Button type="submit" variant="outlined" fullWidth>Filtrar</Button>
          </Grid>
        </Grid>
      </Paper>
      <Tabela
        colunas={[
          { titulo: "Nome" },
          { titulo: "Turmas" },
          { titulo: "Responsável", esconderNoCelular: true },
          { titulo: "Telefone", esconderNoCelular: true },
          { titulo: "Situação" },
        ]}
        vazio="Nenhum aluno encontrado."
        linhas={alunos.map((a) => [
          <LinkTexto key="n" href={`/alunos/${a.id}`}>{a.nome}</LinkTexto>,
          a.turmas.map((m) => m.turma.nome).join(", "),
          a.responsavel,
          a.telefone,
          <Situacao key="s" ativo={a.ativo} />,
        ])}
      />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{alunos.length} aluno(s)</Typography>
    </>
  );
}
