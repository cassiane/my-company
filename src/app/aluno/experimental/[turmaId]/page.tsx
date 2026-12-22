import { notFound } from "next/navigation";
import Alert from "@mui/material/Alert";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { valorExperimental } from "@/lib/modalidades";
import { exigirAluno } from "@/lib/sessao";
import { BotaoLink, Cabecalho, Vazio } from "@/components/ui";
import { opcoesExperimental, semExperimental } from "../../dados";
import { EscolherData } from "./EscolherData";

export default async function ExperimentalPage({ params }: { params: Promise<{ turmaId: string }> }) {
  const { alunos } = await exigirAluno();
  const { turmaId } = await params;
  const turma = await db.turma.findFirst({ where: { id: turmaId, ativa: true }, select: { nome: true, experimentalCentavos: true } });
  if (!turma) notFound();
  const bloqueadas = await Promise.all(alunos.map((a) => semExperimental(a.id)));
  const podem = alunos.filter((_, i) => !bloqueadas[i].has(turmaId));
  const liberado = alunos.length === 0 || podem.length > 0;
  const opcoes = liberado ? await opcoesExperimental(turmaId) : [];

  return (
    <>
      <Cabecalho titulo="Marcar aula experimental">
        <BotaoLink href="/aluno" variant="outlined">Voltar</BotaoLink>
      </Cabecalho>
      <Stack spacing={2} sx={{ maxWidth: 480 }}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" component="h2" sx={{ overflowWrap: "anywhere" }}>{turma.nome}</Typography>
          <Typography color="text.secondary">{valorExperimental(turma.experimentalCentavos)}</Typography>
        </Paper>
        {!liberado ? (
          <Alert severity="info">Você já faz, já fez ou já marcou aula experimental desta modalidade.</Alert>
        ) : opcoes.length === 0 ? (
          <Paper><Vazio>Nenhuma aula com vaga nos próximos dias. Fale com a escola.</Vazio></Paper>
        ) : (
          <EscolherData turmaId={turmaId} alunos={podem} opcoes={opcoes.map(({ dia, hora, horaFim, professores }) => ({ dia, hora, horaFim, professores }))} />
        )}
      </Stack>
    </>
  );
}
