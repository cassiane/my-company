"use client";

import { useActionState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { EstadoForm } from "@/lib/form";

export function ObservacoesAula({
  acao,
  texto,
  somenteLeitura,
}: {
  acao: (estado: EstadoForm, form: FormData) => Promise<EstadoForm & { salvo?: boolean }>;
  texto: string;
  somenteLeitura: boolean;
}) {
  const [estado, enviar, enviando] = useActionState(acao, undefined);
  if (somenteLeitura) {
    if (!texto) return null;
    return (
      <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, mt: 2 }}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 600, mb: 1 }}>Observações</Typography>
        <Typography sx={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{texto}</Typography>
      </Paper>
    );
  }
  return (
    <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, mt: 2 }}>
      <form action={enviar}>
        <Stack spacing={1.5}>
          <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>Observações</Typography>
          {estado?.erro && <Alert severity="error">{estado.erro}</Alert>}
          {estado && "salvo" in estado && estado.salvo && <Alert severity="success">Observações salvas.</Alert>}
          <TextField id="observacoes" name="observacoes" label="Observações da aula" multiline minRows={3} defaultValue={texto} placeholder="Ex.: conteúdo da aula, recados, ocorrências" />
          <div>
            <Button type="submit" variant="contained" disabled={enviando} sx={{ width: { xs: "100%", sm: "auto" } }}>
              {enviando ? "Salvando..." : "Salvar observações"}
            </Button>
          </div>
        </Stack>
      </form>
    </Paper>
  );
}
