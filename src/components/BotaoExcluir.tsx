"use client";

import { useActionState } from "react";
import type { EstadoForm } from "@/lib/form";

export function BotaoExcluir({
  acao,
  pergunta,
}: {
  acao: (estado: EstadoForm, form: FormData) => Promise<EstadoForm>;
  pergunta: string;
}) {
  const [estado, enviar, enviando] = useActionState(acao, undefined);
  return (
    <form
      action={enviar}
      onSubmit={(e) => {
        if (!window.confirm(pergunta)) e.preventDefault();
      }}
    >
      {estado?.erro && <p className="erro">{estado.erro}</p>}
      <button type="submit" className="botao perigo" disabled={enviando}>
        Excluir
      </button>
    </form>
  );
}
