import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Add from "@mui/icons-material/Add";
import { hojeSP } from "@/lib/agenda";
import { db } from "@/lib/db";
import { horariosDaModalidade, professoresDaModalidade } from "@/lib/modalidades";
import { exigirFinanceiro } from "@/lib/sessao";
import { cobraPorVezes, type Precos } from "@/lib/mensalidade";
import { veFinanceiro } from "@/lib/token";
import { formatarReais } from "@/lib/rateio";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto, Situacao } from "@/components/ui";

const reais = (v: number | null) => (v === null ? "—" : formatarReais(v));

/** Um valor ou um por quantidade de aulas na semana. */
function precos(t: Precos) {
  if (!cobraPorVezes(t)) return reais(t.mensalidadeCentavos);
  return [["1x", t.mensalidadeCentavos], ["2x", t.mensalidade2xCentavos], ["3x+", t.mensalidade3xCentavos] as const]
    .filter(([, v]) => v !== null)
    .map(([vezes, v]) => <Box key={vezes} sx={{ whiteSpace: "nowrap" }}>{vezes} {reais(v as number)}</Box>);
}

export default async function TurmasPage({ searchParams }: { searchParams: Promise<{ situacao?: string }> }) {
  const usuario = await exigirFinanceiro();
  const mostrarValor = veFinanceiro(usuario.papel);
  const { situacao = "ativas" } = await searchParams;
  const turmas = await db.turma.findMany({
    where: situacao === "todas" ? {} : { ativa: situacao === "ativas" },
    orderBy: { nome: "asc" },
    include: {
      profissional: { select: { nome: true } },
      horarios: { select: { diaSemana: true, horaInicio: true, horaFim: true, quinzenal: true, mensal: true, dataFim: true, instrutores: { select: { nome: true }, orderBy: { nome: "asc" } } } },
      _count: { select: { alunos: { where: { situacao: "ATIVA", aluno: { ativo: true } } } } },
    },
  });

  const hoje = hojeSP();

  return (
    <>
      <Cabecalho titulo="Modalidades">
        <BotaoLink href="/turmas/novo" startIcon={<Add />}>Nova modalidade</BotaoLink>
      </Cabecalho>
      <Paper component="form" sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField select id="situacao" name="situacao" label="Situação" defaultValue={situacao} sx={{ maxWidth: { sm: 240 } }}>
            <MenuItem value="ativas">Ativas</MenuItem>
            <MenuItem value="inativas">Inativas</MenuItem>
            <MenuItem value="todas">Todas</MenuItem>
          </TextField>
          <Button type="submit" variant="outlined">Filtrar</Button>
        </Stack>
      </Paper>
      <Tabela
        colunas={[
          { titulo: "Modalidade" },
          { titulo: "Dias e horário", esconderNoCelular: true },
          { titulo: "Professor", esconderNoCelular: true },
          ...(mostrarValor ? [{ titulo: "Mensalidade", direita: true }] : []),
          { titulo: "Matrículas ativas", direita: true },
        ]}
        vazio="Nenhuma modalidade encontrada."
        linhas={turmas.map((t) => {
          const professores = professoresDaModalidade(t, hoje);
          return [
          <Box key="n">
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
              <LinkTexto href={`/turmas/${t.id}`}>{t.nome}</LinkTexto>
              {!t.ativa && <Situacao ativo={false} nao="Inativa" />}
            </Stack>
            {t.categoria && <Typography variant="body2" color="text.secondary">Categoria: {t.categoria}</Typography>}
            {/* No celular a coluna Professor some: o nome vai embaixo da modalidade. */}
            {professores && <Typography variant="body2" color="text.secondary" sx={{ display: { md: "none" } }}>{professores}</Typography>}
          </Box>,
          horariosDaModalidade(t, hoje).map((l) => <div key={l}>{l}</div>),
          professores,
          ...(mostrarValor ? [precos(t)] : []),
          <LinkTexto key="q" href={`/turmas/${t.id}`}>{t._count.alunos}</LinkTexto>,
          ];
        })}
      />
    </>
  );
}
