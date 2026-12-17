"use client";

import { useState, useTransition } from "react";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import type { SituacaoMatricula as Situacao } from "@prisma/client";
import { SITUACOES } from "@/lib/matriculas";
import { mudarSituacao } from "./actions";

/** Lista para trocar a situação da matrícula; salva ao escolher. */
export function SituacaoMatricula({ alunoId, turmaId, situacao }: { alunoId: string; turmaId: string; situacao: Situacao }) {
  const [valor, setValor] = useState<Situacao>(situacao);
  const [salvando, iniciar] = useTransition();
  return (
    <TextField
      select
      size="small"
      label="Situação"
      value={valor}
      disabled={salvando}
      sx={{ minWidth: 150 }}
      onChange={(e) => {
        const novo = e.target.value as Situacao;
        setValor(novo);
        iniciar(async () => {
          await mudarSituacao(alunoId, turmaId, novo);
        });
      }}
    >
      {SITUACOES.map((s) => <MenuItem key={s.valor} value={s.valor}>{s.nome}</MenuItem>)}
    </TextField>
  );
}
