"use client";

import { useActionState, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import type { EstadoForm } from "@/lib/form";

export function BotaoExcluir({
  acao,
  pergunta,
}: {
  acao: (estado: EstadoForm, form: FormData) => Promise<EstadoForm>;
  pergunta: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [estado, enviar, enviando] = useActionState(acao, undefined);
  return (
    <>
      <Button color="error" variant="outlined" startIcon={<DeleteOutline />} onClick={() => setAberto(true)}>
        Excluir
      </Button>
      <Dialog open={aberto} onClose={() => setAberto(false)} fullWidth maxWidth="xs">
        <form action={enviar}>
          <DialogTitle>Confirmar exclusão</DialogTitle>
          <DialogContent>
            <DialogContentText>{pergunta}</DialogContentText>
            {estado?.erro && <Alert severity="warning" sx={{ mt: 2 }}>{estado.erro}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" color="error" variant="contained" disabled={enviando}>
              Excluir
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
