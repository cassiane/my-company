import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import { CampoMes } from "./CampoMes";

export function FiltroMes({ mes, rotulo }: { mes: string; rotulo: string }) {
  return (
    <Paper component="form" sx={{ p: 2, mb: 2 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-end" } }}>
        <div style={{ flex: 1, maxWidth: 420 }}>
          <CampoMes name="mes" rotulo={rotulo} valorInicial={mes} />
        </div>
        <Button type="submit" variant="outlined">Filtrar</Button>
      </Stack>
    </Paper>
  );
}
