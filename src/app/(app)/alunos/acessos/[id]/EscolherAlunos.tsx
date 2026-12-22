"use client";

import { useState } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";

type Aluno = { id: string; nome: string };

/** Alunos vistos por um acesso (ex.: irmãos no login do responsável). */
export function EscolherAlunos({ opcoes, iniciais }: { opcoes: Aluno[]; iniciais: Aluno[] }) {
  const [escolhidos, setEscolhidos] = useState(iniciais);
  return (
    <>
      <Autocomplete
        multiple
        options={opcoes}
        value={escolhidos}
        onChange={(_, v) => setEscolhidos(v)}
        getOptionLabel={(a) => a.nome}
        getOptionKey={(a) => a.id}
        isOptionEqualToValue={(a, b) => a.id === b.id}
        renderInput={(params) => (
          <TextField {...params} label="Alunos deste acesso" helperText="Um responsável pode acompanhar mais de um aluno no mesmo login." />
        )}
      />
      {escolhidos.map((a) => <input key={a.id} type="hidden" name="alunos" value={a.id} />)}
    </>
  );
}
