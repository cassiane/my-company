import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO, lerSessao, paginaInicial, podeAcessar } from "@/lib/token";

const PUBLICAS = ["/login", "/primeiro-acesso", "/registro", "/recuperar-senha", "/nova-senha"];

export async function middleware(req: NextRequest) {
  const caminho = req.nextUrl.pathname;
  if (PUBLICAS.includes(caminho)) return NextResponse.next();
  // O assistente usa a própria chave (conferida em cada rota), não o login.
  if (caminho.startsWith("/api/assistente/")) return NextResponse.next();

  const sessao = await lerSessao(req.cookies.get(COOKIE_SESSAO)?.value);
  if (!sessao) return NextResponse.redirect(new URL("/login", req.url));
  if (!podeAcessar(sessao.papel, caminho)) {
    return NextResponse.redirect(new URL(paginaInicial(sessao.papel), req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico|logo.png|icon.png|apple-icon.png).*)"],
};
