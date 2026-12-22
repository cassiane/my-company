import Alert from "@mui/material/Alert";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { emailLigado } from "@/lib/email";
import { trocaDiretaNoStaging } from "@/lib/recuperacao";
import { Formulario } from "@/components/Formulario";
import { TelaLogin } from "@/components/TelaLogin";
import { BotaoLink } from "@/components/ui";
import { pedirNovaSenha } from "./actions";
import { TrocaDireta } from "./TrocaDireta";

export default async function RecuperarSenhaPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const direto = trocaDiretaNoStaging();
  const porEmail = emailLigado();
  return (
    <TelaLogin titulo="Esqueci minha senha">
      {ok ? (
        <Alert severity="success">
          {porEmail
            ? "Se este e-mail tiver acesso, você vai receber um link para criar uma nova senha. Confira também o spam. Se não chegar, fale com a escola."
            : "Pedido enviado. Se este e-mail tiver acesso, a escola vai mandar um link para você criar uma nova senha."}
        </Alert>
      ) : (
        <>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            Informe o e-mail que você usa para entrar.{" "}
            {direto
              ? "Este é o ambiente de teste: você cria a nova senha em seguida."
              : `${porEmail ? "Enviaremos" : "A escola vai mandar"} um link para você criar uma nova senha.`}
          </Typography>
          {direto ? <TrocaDireta /> : (
          <Formulario acao={pedirNovaSenha} botao="Pedir nova senha">
            <TextField id="email" name="email" type="email" label="E-mail" required autoComplete="username" size="medium" />
          </Formulario>
          )}
        </>
      )}
      <BotaoLink href="/login" variant="text" fullWidth sx={{ mt: 1.5 }}>Voltar para o login</BotaoLink>
    </TelaLogin>
  );
}
