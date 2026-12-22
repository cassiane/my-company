import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";

/** Mostrado enquanto a equipe não ligou o acesso a um aluno. */
export function AguardandoLiberacao() {
  return (
    <Alert severity="info">
      <AlertTitle>Aguardando a liberação da escola</AlertTitle>
      Seu registro foi recebido. Assim que a escola confirmar, suas aulas e o envio de comprovantes aparecem aqui.
    </Alert>
  );
}
