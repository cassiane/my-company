import Chip from "@mui/material/Chip";
import { emBeta, type Novidade } from "@/lib/novidades";

/** Etiqueta "Beta" para funcionalidades novas (some sozinha depois do período Beta). */
export function SeloBeta({ novidade }: { novidade: Novidade }) {
  if (!emBeta(novidade)) return null;
  return (
    <Chip
      label="Beta"
      size="small"
      color="secondary"
      sx={{ height: 20, fontSize: "0.7rem", fontWeight: 700, flexShrink: 0, "& .MuiChip-label": { px: 0.75 } }}
    />
  );
}
