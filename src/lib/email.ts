import "server-only";
import nodemailer from "nodemailer";

/** E-mail automático ligado? Usa o Gmail da escola (EMAIL_USUARIO + EMAIL_SENHA_APP). */
export function emailLigado(): boolean {
  return !!(process.env.EMAIL_USUARIO && process.env.EMAIL_SENHA_APP);
}

export async function enviarEmail(para: string, assunto: string, texto: string): Promise<void> {
  const usuario = process.env.EMAIL_USUARIO!;
  const servidor = nodemailer.createTransport({
    host: process.env.EMAIL_SERVIDOR ?? "smtp.gmail.com",
    port: Number(process.env.EMAIL_PORTA ?? 465),
    secure: !process.env.EMAIL_PORTA || process.env.EMAIL_PORTA === "465",
    auth: { user: usuario, pass: process.env.EMAIL_SENHA_APP! },
  });
  // `to` como objeto: o endereço nunca é lido como uma lista de destinatários.
  await servidor.sendMail({ from: { name: "Passo a Passo", address: usuario }, to: { name: "", address: para }, subject: assunto, text: texto });
}
