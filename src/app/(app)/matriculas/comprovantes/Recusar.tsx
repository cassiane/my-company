"use client";

import { useActionState, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import type { EstadoForm } from "@/lib/form";

export function Recusar({ acao }: { acao: (estado: EstadoForm, form: FormData) => Promise<EstadoForm> }) {
  const [aberto, setAberto] = useState(false);
  const [estado, enviar, enviando] = useActionState(acao, undefined);
  return (
    <>
      <Button color="error" variant="outlined" onClick={() => setAberto(true)}>Recusar</Button>
      <Dialog open={aberto} onClose={() => setAberto(false)} fullWidth maxWidth="xs">
        <form action={enviar}>
          <DialogTitle>Recusar comprovante</DialogTitle>
          <DialogContent>
            {estado?.erro && <Alert severity="error" sx={{ mb: 2 }}>{estado.erro}</Alert>}
            <TextField name="motivo" label="Motivo (o aluno vai ver)" required multiline minRows={2} placeholder="Ex.: a foto está ilegível" sx={{ mt: 1 }} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAberto(false)}>Voltar</Button>
            <Button type="submit" color="error" variant="contained" disabled={enviando}>Recusar</Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
