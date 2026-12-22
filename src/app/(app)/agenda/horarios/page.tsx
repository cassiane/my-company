import NextLink from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBack from "@mui/icons-material/ArrowBack";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { corDaTurma } from "@/lib/agenda";
import { Cabecalho, LinkTexto, Vazio } from "@/components/ui";
import { HorarioExistente, NovoHorario } from "./HorarioForm";

const ORDEM = (d: number) => (d + 6) % 7; // segunda primeiro

export default async function HorariosPage() {
  await exigirUsuario();
  const turmas = await db.turma.findMany({
    where: { ativa: true },
    orderBy: { nome: "asc" },
    include: {
      profissional: { select: { nome: true } },
      horarios: { include: { instrutores: { select: { nome: true }, orderBy: { nome: "asc" } } } },
    },
  });

  return (
    <>
      <Cabecalho titulo="Horários da agenda">
        <Button component={NextLink} href="/agenda" variant="outlined" startIcon={<ArrowBack />}>Voltar para a agenda</Button>
      </Cabecalho>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Cada horário se repete toda semana (ou a cada 15 dias, ou uma vez por mês) e aparece na agenda. Horários sem instrutor ou vagas
        próprios usam o professor e as vagas do cadastro da modalidade. Para cadastrar vários de uma vez, use Nova aula na agenda.
      </Typography>

      {turmas.length === 0 ? (
        <Paper><Vazio>Nenhuma modalidade ativa. <NextLink href="/turmas/novo">Cadastre uma modalidade</NextLink> primeiro.</Vazio></Paper>
      ) : (
        <Stack spacing={2}>
          {turmas.map((t) => (
            <Paper key={t.id} sx={{ p: { xs: 2, sm: 2.5 }, borderLeft: 6, borderLeftColor: corDaTurma(t.id) }}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", mb: 1.5 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{t.nome}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {t.profissional?.nome ?? "Sem professor"}
                    {t.capacidade ? ` · ${t.capacidade} vagas` : ""}
                  </Typography>
                </Box>
                <LinkTexto href={`/turmas/${t.id}`}>Editar modalidade</LinkTexto>
              </Stack>
              <Stack spacing={1.5} divider={<Divider flexItem />}>
                {[...t.horarios]
                  .sort((a, b) => ORDEM(a.diaSemana) - ORDEM(b.diaSemana) || a.horaInicio.localeCompare(b.horaInicio))
                  .map((h) => <HorarioExistente key={h.id} horario={h} />)}
                <NovoHorario turmaId={t.id} />
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </>
  );
}
