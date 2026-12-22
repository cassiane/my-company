"use client";

import { useActionState, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormGroup from "@mui/material/FormGroup";
import type { EstadoForm } from "@/lib/form";

/** Horários da modalidade que o aluno frequenta. */
export function HorariosMatricula({
  modalidade,
  horarios,
  acao,
}: {
  modalidade: string;
  horarios: { id: string; texto: string; frequenta: boolean }[];
  acao: (estado: EstadoForm, form: FormData) => Promise<EstadoForm>;
}) {
  const [aberto, setAberto] = useState(false);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [estado, enviar, enviando] = useActionState(acao, undefined);
  useEffect(() => {
    if (estado && !estado.erro) setAberto(false);
  }, [estado]);
  return (
    <>
      <Button variant="outlined" onClick={() => { setMarcados(horarios.filter((h) => h.frequenta).map((h) => h.id)); setAberto(true); }}>Horários</Button>
      <Dialog open={aberto} onClose={() => setAberto(false)} fullWidth maxWidth="xs">
        <form action={enviar}>
          <DialogTitle>Horários em {modalidade}</DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ mb: 1 }}>
              Marque só os horários que o aluno frequenta. Ele aparece na chamada desses horários e só pode repor nos outros horários desta modalidade.
            </DialogContentText>
            {estado?.erro && <Alert severity="error" sx={{ mb: 1 }}>{estado.erro}</Alert>}
            <FormGroup>
              {horarios.map((h) => (
                <FormControlLabel
                  key={h.id}
                  label={h.texto}
                  control={
                    <Checkbox
                      name="horarios"
                      value={h.id}
                      checked={marcados.includes(h.id)}
                      onChange={(e) => setMarcados((ids) => (e.target.checked ? [...ids, h.id] : ids.filter((x) => x !== h.id)))}
                    />
                  }
                />
              ))}
            </FormGroup>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={enviando || marcados.length === 0}>{enviando ? "Salvando..." : "Salvar"}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
