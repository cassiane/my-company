import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import { corDaTurma, hojeSP } from "@/lib/agenda";
import { db } from "@/lib/db";
import { enderecoFoto } from "@/lib/fotoTurma";
import { resumoHorarios } from "@/lib/modalidades";
import { exigirAluno } from "@/lib/sessao";
import { SeloBeta } from "@/components/SeloBeta";
import { BotaoLink, Cabecalho, Vazio } from "@/components/ui";
import { AguardandoLiberacao } from "./AguardandoLiberacao";

/** Tela inicial do aluno: todas as modalidades ativas da escola, com a foto de cada uma. */
export default async function InicioAlunoPage() {
  const { alunos } = await exigirAluno();
  const hoje = hojeSP();
  const turmas = await db.turma.findMany({
    where: { ativa: true },
    orderBy: { nome: "asc" },
    select: {
      id: true,
      nome: true,
      descricao: true,
      diasHorario: true,
      profissional: { select: { nome: true } },
      horarios: { include: { instrutores: { select: { nome: true }, orderBy: { nome: "asc" } } } },
      foto: { select: { atualizadoEm: true } },
    },
  });

  return (
    <>
      <Cabecalho titulo={<>Nossas modalidades <SeloBeta novidade="inicioAluno" /></>}>
        {alunos.length > 0 && <BotaoLink href="/aluno/aulas" startIcon={<CalendarMonthOutlined />}>Minhas aulas</BotaoLink>}
      </Cabecalho>
      <Stack spacing={2}>
        {alunos.length === 0 && <AguardandoLiberacao />}
        {turmas.length === 0 && <Paper><Vazio>Nenhuma modalidade cadastrada.</Vazio></Paper>}
        <Grid container spacing={2}>
          {turmas.map((t) => {
            const foto = enderecoFoto(`/aluno/modalidade/${t.id}/foto`, t.foto);
            const horarios = resumoHorarios(t.horarios, hoje);
            const instrutores = [...new Set(t.horarios.flatMap((h) => h.instrutores.map((i) => i.nome)))];
            const professores = instrutores.length ? instrutores.join(" · ") : t.profissional?.nome;
            const linhas = horarios.length ? horarios : t.diasHorario ? [t.diasHorario] : [];
            return (
              <Grid key={t.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  {foto ? (
                    <Box component="img" src={foto} alt={`Foto de ${t.nome}`} loading="lazy" sx={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover" }} />
                  ) : (
                    <Box aria-hidden sx={{ aspectRatio: { xs: "2", sm: "1" }, display: "grid", placeItems: "center", bgcolor: corDaTurma(t.id), color: "#fff", fontSize: "4rem", fontWeight: 700 }}>
                      {t.nome.trim().charAt(0).toUpperCase()}
                    </Box>
                  )}
                  <CardContent>
                    <Typography variant="h6" component="h2" sx={{ overflowWrap: "anywhere" }}>{t.nome}</Typography>
                    {professores && <Detalhe icone={<PersonOutlined fontSize="small" />}>{professores}</Detalhe>}
                    {linhas.map((l) => <Detalhe key={l} icone={<ScheduleOutlined fontSize="small" />}>{l}</Detalhe>)}
                    {t.descricao && <Typography variant="body2" sx={{ mt: 1, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{t.descricao}</Typography>}
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Stack>
    </>
  );
}

function Detalhe({ icone, children }: { icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ mt: 0.5, alignItems: "flex-start", color: "text.secondary" }}>
      {icone}
      <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: "anywhere" }}>{children}</Typography>
    </Stack>
  );
}
