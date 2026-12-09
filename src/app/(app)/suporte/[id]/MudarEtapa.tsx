"use client";

import { useActionState } from "react";
import type { StatusPedido } from "@prisma/client";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import type { EstadoForm } from "@/lib/form";
import { STATUS_PEDIDO } from "@/lib/suporte";

export function MudarEtapa({
  status,
  acao,
}: {
  status: StatusPedido;
  acao: (estado: EstadoForm, form: FormData) => Promise<EstadoForm>;
}) {
  const [estado, enviar, enviando] = useActionState(acao, undefined);
  return (
    <form action={enviar}>
      <Stack spacing={1.5}>
        {estado?.erro && <Alert severity="error">{estado.erro}</Alert>}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
          <TextField select id="status" name="status" label="Etapa no quadro" defaultValue={status} key={status} sx={{ maxWidth: { sm: 300 } }}>
            {STATUS_PEDIDO.map((s) => <MenuItem key={s.valor} value={s.valor}>{s.nome}</MenuItem>)}
          </TextField>
          <Button type="submit" variant="outlined" disabled={enviando}>{enviando ? "Salvando..." : "Mover"}</Button>
        </Stack>
      </Stack>
    </form>
  );
}
