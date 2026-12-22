"use client";

import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";

/** Escolhe uma categoria já usada ou digita uma nova. */
export function CampoCategoria({ atual, categorias }: { atual: string; categorias: string[] }) {
  return (
    <Autocomplete
      id="categoria"
      freeSolo
      options={categorias}
      defaultValue={atual}
      renderInput={(params) => (
        <TextField {...params} name="categoria" label="Categoria" placeholder="Ex.: Kangoo" helperText="O aluno pode repor em modalidades da mesma categoria. Vazio, só repõe nesta." />
      )}
    />
  );
}
