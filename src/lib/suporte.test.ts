import { describe, expect, it } from "vitest";
import { STATUS_PEDIDO, infoStatus, lerStatus, lerTipo, podeVerPedido } from "./suporte";

describe("suporte", () => {
  it("quadro começa em Novo e termina em Em produção (antes de Cancelado)", () => {
    expect(STATUS_PEDIDO[0].valor).toBe("NOVO");
    expect(STATUS_PEDIDO.at(-2)!.valor).toBe("EM_PRODUCAO");
    expect(infoStatus("EM_TESTES").nome).toBe("Em testes");
  });

  it("só aceita status e tipos conhecidos", () => {
    expect(lerStatus("EM_TESTES")).toBe("EM_TESTES");
    expect(lerStatus("XYZ")).toBeNull();
    expect(lerTipo("MELHORIA")).toBe("MELHORIA");
    expect(lerTipo("")).toBeNull();
  });

  it("pedido é visto por quem abriu ou pela administração", () => {
    expect(podeVerPedido({ usuarioId: "a", papel: "PROFESSOR" }, { autorId: "a" })).toBe(true);
    expect(podeVerPedido({ usuarioId: "b", papel: "FINANCEIRO" }, { autorId: "a" })).toBe(false);
    expect(podeVerPedido({ usuarioId: "b", papel: "ADMIN" }, { autorId: "a" })).toBe(true);
  });
});
