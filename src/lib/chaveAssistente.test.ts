import { describe, expect, it } from "vitest";
import { lerChaveDoCabecalho, lerChaveSimples, novaChave, resumoChave } from "./chaveAssistente";

describe("chave do assistente", () => {
  it("gera chaves diferentes e longas", () => {
    const a = novaChave();
    expect(a.startsWith("pap_")).toBe(true);
    expect(a.length).toBeGreaterThan(40);
    expect(novaChave()).not.toBe(a);
  });

  it("resumo é sempre o mesmo para a mesma chave", async () => {
    const c = novaChave();
    expect(await resumoChave(c)).toBe(await resumoChave(c));
    expect(await resumoChave(c)).toHaveLength(64);
  });

  it("lê a chave só no formato Bearer pap_...", () => {
    const c = novaChave();
    expect(lerChaveDoCabecalho(`Bearer ${c}`)).toBe(c);
    expect(lerChaveDoCabecalho(null)).toBeNull();
    expect(lerChaveDoCabecalho("Bearer xyz")).toBeNull();
    expect(lerChaveDoCabecalho(c)).toBeNull();
  });

  it("aceita a chave pura no cabeçalho X-Assistente-Chave", () => {
    const c = novaChave();
    expect(lerChaveSimples(c)).toBe(c);
    expect(lerChaveSimples(` ${c} `)).toBe(c);
    expect(lerChaveSimples("abc")).toBeNull();
    expect(lerChaveSimples(null)).toBeNull();
  });
});
