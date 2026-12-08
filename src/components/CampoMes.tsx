"use client";

import { useState } from "react";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/**
 * Escolha de mês e ano com duas listas (funciona em todos os navegadores,
 * inclusive Safari no Mac). Envia o valor "AAAA-MM" no campo `name`.
 */
export function CampoMes({
  name,
  rotulo,
  valorInicial,
  ajuda,
}: {
  name: string;
  rotulo: string;
  valorInicial: string;
  ajuda?: string;
}) {
  const [ano, setAno] = useState(valorInicial.slice(0, 4));
  const [mes, setMes] = useState(valorInicial.slice(5, 7));
  const anoAtual = new Date().getFullYear();
  const anos: string[] = [];
  for (let a = anoAtual + 1; a >= anoAtual - 6; a--) anos.push(String(a));
  if (!anos.includes(ano)) anos.push(ano);

  return (
    <div>
      <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.75 }}>{rotulo}</Typography>
      <Stack direction="row" spacing={1}>
        <TextField select label="Mês" value={mes} onChange={(e) => setMes(e.target.value)} sx={{ flex: 2 }}>
          {MESES.map((m, i) => {
            const v = String(i + 1).padStart(2, "0");
            return <MenuItem key={v} value={v}>{m}</MenuItem>;
          })}
        </TextField>
        <TextField select label="Ano" value={ano} onChange={(e) => setAno(e.target.value)} sx={{ flex: 1, minWidth: 96 }}>
          {anos.map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}
        </TextField>
      </Stack>
      <input type="hidden" name={name} value={`${ano}-${mes}`} />
      {ajuda && <Typography variant="caption" color="text.secondary">{ajuda}</Typography>}
    </div>
  );
}
