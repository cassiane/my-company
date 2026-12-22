import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Formulario } from "@/components/Formulario";
import { TelaLogin } from "@/components/TelaLogin";
import { BotaoLink } from "@/components/ui";
import { registrarAluno } from "./actions";

export default function RegistroPage() {
  return (
    <TelaLogin titulo="Registro do aluno">
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Crie seu acesso para ver suas aulas, fazer check-in, remarcar e enviar comprovantes. A escola confere os dados e libera.
      </Typography>
      <Formulario acao={registrarAluno} botao="Criar meu acesso">
        <TextField id="nome" name="nome" label="Nome completo do aluno" required autoComplete="name" size="medium" />
        <TextField id="dataNascimento" name="dataNascimento" type="date" label="Data de nascimento (opcional)" size="medium" />
        <TextField id="telefone" name="telefone" type="tel" label="Telefone" required autoComplete="tel" size="medium" />
        <TextField id="email" name="email" type="email" label="E-mail" required autoComplete="username" size="medium" />
        <TextField id="senha" name="senha" type="password" label="Senha (mínimo 8 caracteres)" required autoComplete="new-password" size="medium" slotProps={{ htmlInput: { minLength: 8 } }} />
        <TextField id="confirmacao" name="confirmacao" type="password" label="Repita a senha" required autoComplete="new-password" size="medium" slotProps={{ htmlInput: { minLength: 8 } }} />
      </Formulario>
      <BotaoLink href="/login" variant="text" fullWidth sx={{ mt: 1.5 }}>Já tenho acesso</BotaoLink>
    </TelaLogin>
  );
}
