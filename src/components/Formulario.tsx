"use client";

import { startTransition, useActionState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import type { EstadoForm } from "@/lib/form";

export function Formulario({
  acao,
  botao = "Salvar",
  children,
}: {
  acao: (estado: EstadoForm, form: FormData) => Promise<EstadoForm>;
  botao?: string;
  children: React.ReactNode;
}) {
  const [estado, enviar, enviando] = useActionState(acao, undefined);
  return (
    <form
      action={enviar}
      onSubmit={(e) => {
        // Sem isto o React limpa os campos depois do envio, mesmo quando volta com erro.
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => enviar(dados));
      }}
    >
      <Stack spacing={2.5}>
        {estado?.erro && <Alert severity="error">{estado.erro}</Alert>}
        {children}
        <div>
          <Button type="submit" variant="contained" size="large" disabled={enviando} sx={{ width: { xs: "100%", sm: "auto" } }}>
            {enviando ? "Salvando..." : botao}
          </Button>
        </div>
      </Stack>
    </form>
  );
}
