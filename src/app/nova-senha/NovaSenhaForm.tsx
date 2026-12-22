"use client";

import { useActionState, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { BotaoLink } from "@/components/ui";
import { salvarNovaSenha } from "./actions";

/** O código vem depois do # do link: o navegador não o envia ao servidor nem às estatísticas. */
export function NovaSenhaForm({ tokenInicial }: { tokenInicial?: string }) {
  const [token, setToken] = useState<string | null>(tokenInicial ?? null);
  const [estado, enviar, enviando] = useActionState(salvarNovaSenha, undefined);
  useEffect(() => {
    if (!tokenInicial) setToken(window.location.hash.slice(1));
  }, [tokenInicial]);

  if (estado?.salva) {
    return (
      <Stack spacing={2}>
        <Alert severity="success">Senha alterada.</Alert>
        <BotaoLink href="/login" fullWidth>Entrar</BotaoLink>
      </Stack>
    );
  }
  if (token === "") {
    return (
      <Stack spacing={2}>
        <Alert severity="warning">Link incompleto. Abra o link inteiro que você recebeu ou peça um novo.</Alert>
        <BotaoLink href="/recuperar-senha" fullWidth>Pedir novo link</BotaoLink>
      </Stack>
    );
  }
  const senha = { htmlInput: { minLength: 8 } };
  return (
    <form action={enviar}>
      <Stack spacing={2.5}>
        {estado?.erro && <Alert severity="error">{estado.erro}</Alert>}
        <input type="hidden" name="token" value={token ?? ""} />
        <TextField id="senha" name="senha" type="password" label="Nova senha (mínimo 8 caracteres)" required autoComplete="new-password" size="medium" slotProps={senha} />
        <TextField id="confirmacao" name="confirmacao" type="password" label="Repita a senha" required autoComplete="new-password" size="medium" slotProps={senha} />
        <Button type="submit" variant="contained" size="large" disabled={enviando || !token}>{enviando ? "Salvando..." : "Salvar nova senha"}</Button>
      </Stack>
    </form>
  );
}
