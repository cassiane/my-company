import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircle from "@mui/icons-material/CheckCircle";
import EventRepeat from "@mui/icons-material/EventRepeat";
import HowToReg from "@mui/icons-material/HowToReg";
import { DIAS_SEMANA, corDaTurma, diaBr, diaDaSemana } from "@/lib/agenda";
import { fimDoMes, jaComecou, podeFazerCheckin, ultimoDiaDaLista, type Momento } from "@/lib/areaAluno";
import { textoParaData } from "@/lib/datas";
import { db } from "@/lib/db";
import { pausarNaoRenovadas } from "@/lib/pausaMatriculas";
import { exigirAluno } from "@/lib/sessao";
import { SeloBeta } from "@/components/SeloBeta";
import { BotaoLink, Cabecalho, Vazio } from "@/components/ui";
import { AguardandoLiberacao } from "../AguardandoLiberacao";
import { BotaoAcao } from "../BotaoAcao";
import { fazerCheckin, remarcarAula } from "../actions";
import { agoraSP, carregarAulas, type AulaDoAluno } from "../dados";

const AVISOS: Record<string, string> = {
  reposicao: "Reposição marcada. A aula já aparece na sua lista.",
  desfeita: "Remarcação desfeita. Você continua na aula original.",
};

export default async function MinhasAulasPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { alunos } = await exigirAluno();
  const { ok = "" } = await searchParams;
  const titulo = <>Minhas aulas <SeloBeta novidade="areaAluno" /></>;
  if (alunos.length === 0) return <><Cabecalho titulo={titulo} /><AguardandoLiberacao /></>;

  await pausarNaoRenovadas();
  const agora = agoraSP();
  const ids = alunos.map((a) => a.id);
  const [aulas, creditos, pausadas] = await Promise.all([
    carregarAulas(alunos, agora.dia, ultimoDiaDaLista(agora.dia)),
    db.reposicao.findMany({
      where: { alunoId: { in: ids }, destino: null, data: { gte: textoParaData(`${agora.dia.slice(0, 7)}-01`)! } },
      include: { turma: { select: { nome: true } }, aluno: { select: { nome: true } } },
      orderBy: [{ data: "asc" }, { hora: "asc" }],
    }),
    db.matricula.findMany({ where: { alunoId: { in: ids }, situacao: "PAUSADA" }, include: { turma: { select: { nome: true } } } }),
  ]);
  const varios = alunos.length > 1;
  const dias = [...new Set(aulas.map((a) => a.dia))];

  return (
    <>
      <Cabecalho titulo={titulo} />
      <Stack spacing={2}>
        {AVISOS[ok] && <Alert severity="success">{AVISOS[ok]}</Alert>}
        {pausadas.length > 0 && (
          <Alert severity="warning" action={<BotaoLink href="/aluno/comprovantes" size="small" variant="text" color="inherit">Enviar comprovante</BotaoLink>}>
            Matrícula pausada: {pausadas.map((p) => p.turma.nome).join(", ")}. Envie o comprovante do mês ou fale com a escola.
          </Alert>
        )}

        {creditos.length > 0 && (
          <Paper sx={{ p: 2, borderLeft: 6, borderLeftColor: "secondary.main" }}>
            <Typography variant="h6" component="h2" sx={{ mb: 1 }}>Aulas para repor</Typography>
            <Stack spacing={1.5}>
              {creditos.map((c) => {
                const dia = c.data.toISOString().slice(0, 10);
                return (
                  <Stack key={c.id} direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                        {c.turma.nome}, {diaBr(dia).slice(0, 5)} às {c.hora}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {varios && `${c.aluno.nome} · `}Reponha até {diaBr(fimDoMes(dia)).slice(0, 5)}
                      </Typography>
                    </Box>
                    <BotaoLink href={`/aluno/repor/${c.id}`} startIcon={<EventRepeat />}>Escolher aula</BotaoLink>
                  </Stack>
                );
              })}
            </Stack>
          </Paper>
        )}

        {dias.length === 0 && <Paper><Vazio>Nenhuma aula nos próximos dias.</Vazio></Paper>}
        {dias.map((dia) => (
          <Box key={dia}>
            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1 }}>
              {DIAS_SEMANA[diaDaSemana(dia)]}, {diaBr(dia).slice(0, 5)}
              {dia === agora.dia && <Chip label="Hoje" size="small" color="primary" sx={{ ml: 1 }} />}
            </Typography>
            <Stack spacing={1.25}>
              {aulas.filter((a) => a.dia === dia).map((a) => (
                <CartaoAula key={`${a.alunoId}|${a.turmaId}|${a.hora}`} aula={a} agora={agora} mostrarAluno={varios} />
              ))}
            </Stack>
          </Box>
        ))}
      </Stack>
    </>
  );
}

function CartaoAula({ aula: a, agora, mostrarAluno }: { aula: AulaDoAluno; agora: Momento; mostrarAluno: boolean }) {
  const args = [a.alunoId, a.turmaId, a.dia, a.hora] as const;
  const comecou = jaComecou(a, agora);
  const livre = !a.checkin && a.presente === null && !a.remarcada;
  return (
    <Paper variant="outlined" sx={{ p: 1.5, borderLeft: 5, borderLeftColor: a.remarcada ? "grey.400" : corDaTurma(a.turmaId) }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere", textDecoration: a.remarcada ? "line-through" : "none" }}>
            {a.hora}{a.horaFim && `–${a.horaFim}`} · {a.turmaNome}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {[mostrarAluno ? a.alunoNome : null, a.professores].filter(Boolean).join(" · ")}
          </Typography>
          {a.remarcada && (
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              {a.remarcada.destino
                ? `Remarcada para ${a.remarcada.destino.turmaNome}, ${diaBr(a.remarcada.destino.dia).slice(0, 5)} às ${a.remarcada.destino.hora}`
                : "Você avisou que não vai. Falta escolher a reposição."}
            </Typography>
          )}
        </Box>
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, alignItems: "flex-start", flexShrink: 0 }}>
          {a.reposicaoId && <Chip size="small" color="primary" variant="outlined" label="Reposição" />}
          {a.experimental && <Chip size="small" color="secondary" label="Experimental" />}
          {a.presente === true && <Chip size="small" color="success" icon={<CheckCircle />} label="Presença confirmada" />}
          {a.presente === false && <Chip size="small" color="error" variant="outlined" label="Falta" />}
          {a.presente === null && a.checkin && <Chip size="small" color="success" variant="outlined" icon={<CheckCircle />} label="Check-in feito" />}
          {livre && podeFazerCheckin(a, agora) && (
            <BotaoAcao acao={fazerCheckin.bind(null, ...args)} variant="contained" startIcon={<HowToReg />}>Fazer check-in</BotaoAcao>
          )}
          {livre && !comecou && a.podeRemarcar && !a.avulsa && (
            <BotaoAcao
              acao={remarcarAula.bind(null, ...args)}
              variant="outlined"
              startIcon={<EventRepeat />}
              confirmar={{
                titulo: "Remarcar esta aula?",
                texto: `Você sai de ${a.turmaNome} em ${diaBr(a.dia).slice(0, 5)} às ${a.hora} e pode repor em outro horário de ${a.turmaNome} até ${diaBr(fimDoMes(a.dia)).slice(0, 5)}. Depois disso a reposição é perdida.`,
                botao: "Remarcar",
              }}
            >
              Remarcar
            </BotaoAcao>
          )}
          {!comecou && (a.remarcada || (a.reposicaoId && a.presente === null && !a.checkin)) && (
            <BotaoLink href={`/aluno/repor/${a.remarcada?.id ?? a.reposicaoId}`} variant="outlined">Alterar</BotaoLink>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
