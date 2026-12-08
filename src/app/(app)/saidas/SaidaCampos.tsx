import type { Saida } from "@prisma/client";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { dataParaCampo } from "@/lib/datas";
import { centavosParaCampo } from "@/lib/dinheiro";
import { FORMAS_PAGAMENTO } from "@/lib/pagamento";

export function SaidaCampos({
  saida,
  categorias,
  dataInicial,
}: {
  saida?: Saida;
  categorias: string[];
  dataInicial?: string;
}) {
  return (
    <Grid container spacing={2}>
      <Grid size={12}>
        <TextField id="descricao" name="descricao" label="Descrição" required defaultValue={saida?.descricao} placeholder="Ex.: Aluguel de dezembro" />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          id="categoria"
          name="categoria"
          label="Categoria"
          defaultValue={saida?.categoria ?? ""}
          placeholder="Ex.: Aluguel"
          helperText={categorias.length ? "Digite uma nova ou escolha uma já usada." : undefined}
          slotProps={{ htmlInput: { list: "categorias" } }}
        />
        <datalist id="categorias">
          {categorias.map((c) => <option key={c} value={c} />)}
        </datalist>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="data" name="data" type="date" label="Data" required defaultValue={saida ? dataParaCampo(saida.data) : dataInicial} slotProps={{ inputLabel: { shrink: true } }} />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          id="valor"
          name="valor"
          label="Valor"
          required
          placeholder="500,00"
          defaultValue={centavosParaCampo(saida?.valorCentavos)}
          slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField select id="formaPagamento" name="formaPagamento" label="Forma de pagamento" defaultValue={saida?.formaPagamento ?? "PIX"}>
          {FORMAS_PAGAMENTO.map((f) => <MenuItem key={f.valor} value={f.valor}>{f.nome}</MenuItem>)}
        </TextField>
      </Grid>
      <Grid size={12}>
        <TextField id="observacoes" name="observacoes" label="Observações" multiline minRows={2} defaultValue={saida?.observacoes ?? ""} />
      </Grid>
    </Grid>
  );
}
