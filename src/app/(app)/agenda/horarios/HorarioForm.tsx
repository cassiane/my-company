"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Add from "@mui/icons-material/Add";
import { DIAS_SEMANA } from "@/lib/agenda";
import type { EstadoForm } from "@/lib/form";
import { atualizarHorario, criarHorario, excluirHorario } from "../actions";

// Segunda a domingo, como na agenda.
const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];

function Campos({ diaSemana, horaInicio, horaFim, prefixo }: { diaSemana?: number; horaInicio?: string; horaFim?: string | null; prefixo: string }) {
  return (
    <Stack direction="row" spacing={1} sx={{ flex: 1, minWidth: 0 }}>
      <TextField select size="small" id={`${prefixo}-dia`} name="diaSemana" label="Dia" defaultValue={diaSemana ?? 1} sx={{ flex: 1.3, minWidth: 0 }}>
        {ORDEM_DIAS.map((d) => <MenuItem key={d} value={d}>{DIAS_SEMANA[d]}</MenuItem>)}
      </TextField>
      <TextField size="small" type="time" id={`${prefixo}-inicio`} name="horaInicio" label="Início" required defaultValue={horaInicio ?? ""} sx={{ flex: 1, minWidth: 0 }} />
      <TextField size="small" type="time" id={`${prefixo}-fim`} name="horaFim" label="Término" defaultValue={horaFim ?? ""} sx={{ flex: 1, minWidth: 0 }} />
    </Stack>
  );
}

/** Um horário já cadastrado: muda e salva, ou exclui. */
export function HorarioExistente({ horario }: { horario: { id: string; diaSemana: number; horaInicio: string; horaFim: string | null } }) {
  const [estado, enviar, enviando] = useActionState<EstadoForm, FormData>(atualizarHorario.bind(null, horario.id), undefined);
  const [excluindo, iniciar] = useTransition();
  const [editando, setEditando] = useState(false);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    if (estado && !estado.erro) setEditando(false);
  }, [estado]);
  if (!editando) {
    return (
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <Typography sx={{ flex: 1, minWidth: 0 }}>
          <b>{DIAS_SEMANA[horario.diaSemana]}</b> · {horario.horaInicio}
          {horario.horaFim ? `–${horario.horaFim}` : ""}
        </Typography>
        <IconButton size="small" aria-label="Editar horário" title="Editar horário" onClick={() => setEditando(true)}>
          <EditOutlined fontSize="small" />
        </IconButton>
        <IconButton
          size="small"
          color="error"
          aria-label="Excluir horário"
          title="Excluir horário"
          disabled={excluindo}
          onClick={() => iniciar(() => excluirHorario(horario.id))}
        >
          <DeleteOutline fontSize="small" />
        </IconButton>
      </Stack>
    );
  }
  return (
    <form action={enviar}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
        <Campos prefixo={horario.id} {...horario} />
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Button type="submit" variant="contained" size="small" disabled={enviando}>Salvar</Button>
          <Button size="small" onClick={() => setEditando(false)}>Cancelar</Button>
          <IconButton
            color="error"
            aria-label="Excluir horário"
            title="Excluir horário"
            disabled={excluindo}
            onClick={() => iniciar(() => excluirHorario(horario.id))}
          >
            <DeleteOutline />
          </IconButton>
        </Stack>
      </Stack>
      {estado?.erro && <Alert severity="error" sx={{ mt: 1 }}>{estado.erro}</Alert>}
    </form>
  );
}

/** Novo horário: escolhe a turma (ou já vem fixa) e o dia/hora. */
export function NovoHorario({ turmas, turmaId }: { turmas?: { id: string; nome: string }[]; turmaId?: string }) {
  const [estado, enviar, enviando] = useActionState<EstadoForm, FormData>(criarHorario, undefined);
  const [aberto, setAberto] = useState(false);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    if (estado && !estado.erro) setAberto(false);
  }, [estado]);
  const prefixo = `novo-${turmaId ?? "geral"}`;
  if (!aberto) {
    return (
      <div>
        <Button size="small" startIcon={<Add />} onClick={() => setAberto(true)}>Adicionar horário</Button>
      </div>
    );
  }
  return (
    <form action={enviar}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" }, flexWrap: "wrap" }} useFlexGap>
        {turmaId ? (
          <input type="hidden" name="turmaId" value={turmaId} />
        ) : (
          <TextField select size="small" id={`${prefixo}-turma`} name="turmaId" label="Turma" required defaultValue="" sx={{ minWidth: 200 }}>
            {(turmas ?? []).map((t) => <MenuItem key={t.id} value={t.id}>{t.nome}</MenuItem>)}
          </TextField>
        )}
        <Campos prefixo={prefixo} />
        <Stack direction="row" spacing={1}>
          <Button type="submit" variant="contained" size="small" disabled={enviando}>Salvar</Button>
          <Button size="small" onClick={() => setAberto(false)}>Cancelar</Button>
        </Stack>
      </Stack>
      {estado?.erro && <Alert severity="error" sx={{ mt: 1 }}>{estado.erro}</Alert>}
    </form>
  );
}
