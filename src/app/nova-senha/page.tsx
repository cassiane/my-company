import { TelaLogin } from "@/components/TelaLogin";
import { NovaSenhaForm } from "./NovaSenhaForm";

export default function NovaSenhaPage() {
  return (
    <TelaLogin titulo="Criar nova senha">
      <NovaSenhaForm />
    </TelaLogin>
  );
}
