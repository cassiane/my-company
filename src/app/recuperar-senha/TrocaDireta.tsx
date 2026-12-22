"use client";

import { useActionState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { NovaSenhaForm } from "../nova-senha/NovaSenhaForm";
import { trocarSenhaNoStaging } from "./actions";

/** Só no staging: com o e-mail certo, a nova senha é criada na mesma tela. */
export function TrocaDireta() {
  const [estado, enviar, enviando] = useActionState(trocarSenhaNoStaging, undefined);
  if (estado?.token) return <NovaSenhaForm tokenInicial={estado.token} />;
  return (
    <form action={enviar}>
      <Stack spacing={2.5}>
        {estado?.erro && <Alert severity="error">{estado.erro}</Alert>}
        <TextField id="email" name="email" type="email" label="E-mail" required autoComplete="username" size="medium" />
        <Button type="submit" variant="contained" size="large" disabled={enviando}>{enviando ? "Conferindo..." : "Continuar"}</Button>
      </Stack>
    </form>
  );
}
