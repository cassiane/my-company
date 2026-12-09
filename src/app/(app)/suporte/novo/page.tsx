import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { exigirUsuario } from "@/lib/sessao";
import { LIMITE_MENSAGEM, TIPOS_PEDIDO } from "@/lib/suporte";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { criarPedido } from "../actions";

export default async function NovoPedidoPage() {
  await exigirUsuario();
  return (
    <>
      <Cabecalho titulo="Novo pedido" />
      <Cartao>
        <Formulario acao={criarPedido} botao="Enviar pedido">
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 5 }}>
              <TextField select id="tipo" name="tipo" label="Tipo" required defaultValue="CORRECAO">
                {TIPOS_PEDIDO.map((t) => (
                  <MenuItem key={t.valor} value={t.valor}>{t.nome}: {t.descricao.toLowerCase()}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 7 }}>
              <TextField id="titulo" name="titulo" label="Título" required slotProps={{ htmlInput: { maxLength: 120 } }} placeholder="Ex.: Botão do PDF não baixa no celular" />
            </Grid>
            <Grid size={12}>
              <TextField
                id="descricao"
                name="descricao"
                label="O que você precisa?"
                required
                multiline
                minRows={5}
                slotProps={{ htmlInput: { maxLength: LIMITE_MENSAGEM } }}
                placeholder="Conte em que tela aconteceu, o que você fez, o que esperava e o que aconteceu. Para melhorias, diga o que gostaria de ver."
              />
            </Grid>
          </Grid>
        </Formulario>
      </Cartao>
    </>
  );
}
