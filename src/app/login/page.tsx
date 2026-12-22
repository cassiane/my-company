import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { Formulario } from "@/components/Formulario";
import { TelaLogin } from "@/components/TelaLogin";
import { BotaoLink } from "@/components/ui";
import { entrar } from "./actions";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const semUsuarios = (await db.usuario.count()) === 0;
  return (
    <TelaLogin>
      {semUsuarios ? (
        <>
          <Typography sx={{ mb: 2 }}>Ainda não há ninguém cadastrado.</Typography>
          <BotaoLink href="/primeiro-acesso" fullWidth>Criar o primeiro acesso (administração)</BotaoLink>
        </>
      ) : (
        <>
        <Formulario acao={entrar} botao="Entrar">
          <TextField id="email" name="email" type="email" label="E-mail" required autoComplete="username" size="medium" />
          <TextField id="senha" name="senha" type="password" label="Senha" required autoComplete="current-password" size="medium" />
        </Formulario>
        <BotaoLink href="/recuperar-senha" variant="text" fullWidth sx={{ mt: 1.5 }}>Esqueci minha senha</BotaoLink>
        <BotaoLink href="/registro" variant="text" fullWidth>Sou aluno: criar meu acesso</BotaoLink>
        </>
      )}
    </TelaLogin>
  );
}
