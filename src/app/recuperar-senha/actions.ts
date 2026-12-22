"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { db } from "@/lib/db";
import { emailLigado, enviarEmail } from "@/lib/email";
import { texto, type EstadoForm } from "@/lib/form";
import { MINUTOS_LINK_EMAIL, criarTokenSenha, trocaDiretaNoStaging } from "@/lib/recuperacao";

/** Espera entre dois e-mails para a mesma pessoa. */
const INTERVALO_MS = 5 * 60_000;

/** Endereço do app. Na Vercel vem do ambiente, nunca do cabeçalho enviado por quem pede. */
async function enderecoDoApp(): Promise<string> {
  const daVercel = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_BRANCH_URL;
  return daVercel ? `https://${daVercel}` : `http://${(await headers()).get("host")}`;
}

/**
 * "Esqueci minha senha". A resposta é sempre a mesma, exista ou não o e-mail, e o
 * trabalho roda depois dela: ninguém descobre quem tem acesso.
 */
export async function pedirNovaSenha(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const email = texto(form, "email").toLowerCase();
  if (!email) return { erro: "Informe o e-mail." };
  const endereco = await enderecoDoApp();
  after(async () => {
    const usuario = await db.usuario.findUnique({ where: { email }, include: { recuperacao: true } });
    if (!usuario?.ativo) return;
    const anterior = usuario.recuperacao;
    // Um link que ainda vale não é cancelado por um novo pedido logo em seguida.
    if (anterior?.expiraEm && anterior.expiraEm > new Date() && (!emailLigado() || Date.now() - anterior.criadoEm.getTime() < INTERVALO_MS)) return;
    if (emailLigado()) {
      const token = await criarTokenSenha(usuario.id, MINUTOS_LINK_EMAIL, true);
      try {
        await enviarEmail(
          usuario.email,
          "Nova senha - Passo a Passo",
          `Olá, ${usuario.nome.split(" ")[0]}!\n\nPara criar uma nova senha, abra o link abaixo. Ele vale por 1 hora e só pode ser usado uma vez.\n\n${endereco}/nova-senha#${token}\n\nSe você não pediu, ignore este e-mail: sua senha continua a mesma.`,
        );
        return;
      } catch (e) {
        // Sem e-mail, o pedido vai para a equipe.
        console.error("Falha ao enviar o e-mail de nova senha", e instanceof Error ? e.message : e);
      }
    }
    const pendente = { tokenHash: null, expiraEm: null, pedido: true, criadoEm: new Date() };
    await db.recuperacaoSenha.upsert({ where: { usuarioId: usuario.id }, create: { usuarioId: usuario.id, ...pendente }, update: pendente });
  });
  redirect("/recuperar-senha?ok=1");
}

/** Só no staging: libera a troca na hora, sem e-mail nem equipe. */
export async function trocarSenhaNoStaging(
  _: { erro?: string; token?: string } | undefined,
  form: FormData,
): Promise<{ erro?: string; token?: string }> {
  if (!trocaDiretaNoStaging()) return { erro: "Disponível só no ambiente de teste." };
  const usuario = await db.usuario.findUnique({ where: { email: texto(form, "email").toLowerCase() } });
  if (!usuario?.ativo) return { erro: "Nenhum acesso ativo com este e-mail no ambiente de teste." };
  return { token: await criarTokenSenha(usuario.id, MINUTOS_LINK_EMAIL, false) };
}
