"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import { DIAS_CURTOS, DIAS_SEMANA, diaBr, diaDaSemana, mesAno } from "@/lib/agenda";
import { diasEntre, fimDoMes } from "@/lib/areaAluno";
import { BotaoAcao } from "../../BotaoAcao";
import { marcarExperimental } from "../../actions";

interface Opcao {
  dia: string;
  hora: string;
  horaFim: string | null;
  professores: string | null;
}

/** Calendário do mês: só os dias com aula (e vaga) podem ser escolhidos. */
export function EscolherData({ turmaId, alunos, opcoes }: { turmaId: string; alunos: { id: string; nome: string }[]; opcoes: Opcao[] }) {
  const meses = [...new Set(opcoes.map((o) => o.dia.slice(0, 7)))];
  const [mes, setMes] = useState(0);
  const [dia, setDia] = useState<string | null>(null);
  const [alunoId, setAlunoId] = useState(alunos[0]?.id ?? null);
  const inicio = `${meses[mes]}-01`;
  const comAula = new Set(opcoes.map((o) => o.dia));
  const doDia = opcoes.filter((o) => o.dia === dia);
  const mudarMes = (para: number) => { setMes(para); setDia(null); };

  return (
    <Stack spacing={2}>
      {alunos.length > 1 && (
        <TextField select label="Aluno" value={alunoId ?? ""} onChange={(e) => setAlunoId(e.target.value)}>
          {alunos.map((a) => <MenuItem key={a.id} value={a.id}>{a.nome}</MenuItem>)}
        </TextField>
      )}
      <Paper sx={{ p: 2 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}>
          <IconButton aria-label="Mês anterior" disabled={mes === 0} onClick={() => mudarMes(mes - 1)}><ChevronLeft /></IconButton>
          <Typography sx={{ fontWeight: 600 }}>{mesAno(inicio)}</Typography>
          <IconButton aria-label="Próximo mês" disabled={mes === meses.length - 1} onClick={() => mudarMes(mes + 1)}><ChevronRight /></IconButton>
        </Stack>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5, justifyItems: "center" }}>
          {DIAS_CURTOS.map((d) => <Typography key={d} variant="caption" color="text.secondary">{d}</Typography>)}
          {diasEntre(inicio, fimDoMes(inicio)).map((d, i) => {
            const livre = comAula.has(d);
            const escolhido = d === dia;
            return (
              <ButtonBase
                key={d}
                disabled={!livre}
                onClick={() => setDia(d)}
                aria-label={`${DIAS_SEMANA[diaDaSemana(d)]}, ${diaBr(d)}`}
                aria-pressed={escolhido}
                sx={{
                  gridColumnStart: i === 0 ? diaDaSemana(d) + 1 : undefined,
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  fontWeight: livre ? 700 : 400,
                  border: livre ? 2 : 0,
                  borderColor: "primary.main",
                  color: escolhido ? "primary.contrastText" : livre ? "primary.main" : "text.disabled",
                  bgcolor: escolhido ? "primary.main" : undefined,
                }}
              >
                {Number(d.slice(8))}
              </ButtonBase>
            );
          })}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Os dias com círculo têm aula com vaga.</Typography>
      </Paper>
      {dia && (
        <Paper sx={{ p: 2 }}>
          <Typography sx={{ fontWeight: 600, mb: 1 }}>{DIAS_SEMANA[diaDaSemana(dia)]}, {diaBr(dia)}</Typography>
          <Stack spacing={1.5}>
            {doDia.map((o) => (
              <Stack key={o.hora} direction="row" spacing={1.5} sx={{ justifyContent: "space-between", alignItems: "center" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography>{o.hora}{o.horaFim && ` às ${o.horaFim}`}</Typography>
                  {o.professores && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>{o.professores}</Typography>}
                </Box>
                <BotaoAcao acao={marcarExperimental.bind(null, alunoId, turmaId, o.dia, o.hora)} variant="contained">Agendar</BotaoAcao>
              </Stack>
            ))}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
