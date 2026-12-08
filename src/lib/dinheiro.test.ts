import { describe, expect, it } from "vitest";
import { centavosParaCampo, reaisParaCentavos } from "./dinheiro";

describe("reaisParaCentavos", () => {
  it("entende os formatos comuns", () => {
    expect(reaisParaCentavos("150")).toBe(15000);
    expect(reaisParaCentavos("150,5")).toBe(15050);
    expect(reaisParaCentavos("150,50")).toBe(15050);
    expect(reaisParaCentavos("1.234,56")).toBe(123456);
    expect(reaisParaCentavos("R$ 1.234,56")).toBe(123456);
    expect(reaisParaCentavos("1234.56")).toBe(123456);
    expect(reaisParaCentavos("1.234")).toBe(123400);
    expect(reaisParaCentavos("0,07")).toBe(7);
  });

  it("recusa o que não é valor", () => {
    for (const t of ["", "abc", "-10", "1,234", "10,123", "1.2.3"]) {
      expect(reaisParaCentavos(t)).toBeNull();
    }
  });
});

describe("centavosParaCampo", () => {
  it("formata para o campo", () => {
    expect(centavosParaCampo(123456)).toBe("1234,56");
    expect(centavosParaCampo(null)).toBe("");
  });
});
