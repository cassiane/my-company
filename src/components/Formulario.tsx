"use client";

import { useActionState } from "react";
import type { EstadoForm } from "@/lib/form";

export function Formulario({
  acao,
  botao = "Salvar",
  children,
  className = "formulario",
}: {
  acao: (estado: EstadoForm, form: FormData) => Promise<EstadoForm>;
  botao?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [estado, enviar, enviando] = useActionState(acao, undefined);
  return (
    <form action={enviar} className={className}>
      {estado?.erro && <div className="erro">{estado.erro}</div>}
      {children}
      <div className="acoes">
        <button type="submit" className="botao" disabled={enviando}>
          {enviando ? "Salvando..." : botao}
        </button>
      </div>
    </form>
  );
}
