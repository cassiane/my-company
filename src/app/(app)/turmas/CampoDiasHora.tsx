"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import Typography from "@mui/material/Typography";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { DIAS_CURTOS, DIAS_SEMANA, diaBr, lerDia, proximasAulas } from "@/lib/agenda";
import type { Frequencia } from "@/lib/horariosModalidade";

const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];

/** Dias da semana em bolinhas e uma hora para todos. Ao salvar, vira horário na agenda. */
export function CampoDiasHora({ dias: iniciais, inicio: i, fim: f, frequencia: r, desde: de, textoAntigo }: { dias: number[]; inicio: string; fim: string; frequencia: Frequencia; desde: string; textoAntigo: string | null }) {
  const [dias, setDias] = useState(iniciais);
  const [inicio, setInicio] = useState(i);
  const [fim, setFim] = useState(f);
  const [frequencia, setFrequencia] = useState(r);
  const [desde, setDesde] = useState(de);
  const alternar = (d: number) => setDias((atual) => (atual.includes(d) ? atual.filter((x) => x !== d) : [...atual, d]));
  const semanal = frequencia === "SEMANAL";
  // Mostra as próximas datas, para conferir a semana certa.
  const exemplo =
    !semanal && lerDia(desde)
      ? dias
          .flatMap((d) => proximasAulas({ id: "", turmaId: "", diaSemana: d, horaInicio: "", horaFim: null, quinzenal: frequencia === "QUINZENAL", mensal: frequencia === "MENSAL", dataInicio: new Date(`${desde}T00:00:00Z`) }, desde, 3))
          .sort()
          .slice(0, 3)
      : [];
  return (
    <Box role="group" aria-label="Dias e horário">
      <input type="hidden" name="editaHorarios" value="on" />
      {dias.map((d) => <input key={d} type="hidden" name="dias" value={d} />)}
      <Typography sx={{ fontWeight: 600, mb: 1 }}>Dias da semana</Typography>
      <Stack direction="row" sx={{ gap: { xs: 0.5, sm: 1 }, mb: 2.5, flexWrap: "wrap" }}>
        {ORDEM_DIAS.map((d) => (
          <ToggleButton
            key={d}
            value={d}
            selected={dias.includes(d)}
            onChange={() => alternar(d)}
            aria-label={DIAS_SEMANA[d]}
            sx={{
              width: { xs: 40, sm: 48 }, height: { xs: 40, sm: 48 }, p: 0, borderRadius: "50%", textTransform: "none", fontSize: "0.8rem", fontWeight: 600,
              "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "primary.main", color: "primary.contrastText", borderColor: "primary.main" },
            }}
          >
            {DIAS_CURTOS[d]}
          </ToggleButton>
        ))}
      </Stack>
      <Stack direction="row" spacing={2}>
        <TextField type="time" id="horaInicio" name="horaInicio" label="Hora de início" required={dias.length > 0} value={inicio} onChange={(e) => setInicio(e.target.value)} />
        <TextField type="time" id="horaFim" name="horaFim" label="Hora de fim" value={fim} onChange={(e) => setFim(e.target.value)} />
      </Stack>
      <input type="hidden" name="frequencia" value={frequencia} />
      <Typography sx={{ fontWeight: 600, mt: 2, mb: 1 }}>Repete</Typography>
      <ToggleButtonGroup exclusive fullWidth size="small" color="primary" value={frequencia} onChange={(_, v) => v && setFrequencia(v)} aria-label="Repete" sx={{ maxWidth: 420, "& .MuiToggleButton-root": { textTransform: "none" } }}>
        <ToggleButton value="SEMANAL">Semanal</ToggleButton>
        <ToggleButton value="QUINZENAL">Quinzenal</ToggleButton>
        <ToggleButton value="MENSAL">Mensal</ToggleButton>
      </ToggleButtonGroup>
      {!semanal && (
        <Box sx={{ mt: 2.5 }}>
          <TextField type="date" id="desde" name="desde" label="Primeira aula a partir de" required={dias.length > 0} value={desde} onChange={(e) => setDesde(e.target.value)} sx={{ maxWidth: 420 }} />
          {exemplo.length > 0 && <Typography variant="body2" sx={{ mt: 1 }}>Próximas aulas: {exemplo.map(diaBr).join(", ")}</Typography>}
        </Box>
      )}
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        {textoAntigo
          ? `Cadastro antigo: "${textoAntigo}". Marque os dias e a hora para as aulas aparecerem na agenda.`
          : "A hora vale para todos os dias marcados. Ao salvar, as aulas aparecem na agenda."}
      </Typography>
    </Box>
  );
}
