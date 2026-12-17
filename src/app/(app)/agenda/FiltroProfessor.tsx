"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

/** Filtra a agenda por professor (profissional responsável pela turma). */
export function FiltroProfessor({ profissionais, valor }: { profissionais: { id: string; nome: string }[]; valor: string }) {
  const router = useRouter();
  const caminho = usePathname();
  const params = useSearchParams();
  return (
    <TextField
      select
      size="small"
      id="filtroProfessor"
      label="Professor"
      value={valor}
      onChange={(e) => {
        const p = new URLSearchParams(params);
        if (e.target.value) p.set("prof", e.target.value);
        else p.delete("prof");
        router.push(`${caminho}?${p}`);
      }}
      sx={{ minWidth: { sm: 240 } }}
    >
      <MenuItem value="">Todos os professores</MenuItem>
      {profissionais.map((p) => <MenuItem key={p.id} value={p.id}>{p.nome}</MenuItem>)}
      <MenuItem value="sem">Sem professor</MenuItem>
    </TextField>
  );
}
