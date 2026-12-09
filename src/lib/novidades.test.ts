import { describe, expect, it } from "vitest";
import { DIAS_BETA, NOVIDADES, emBeta } from "./novidades";

describe("selo Beta", () => {
  it("aparece desde a data de lançamento por 30 dias", () => {
    expect(DIAS_BETA).toBe(30);
    expect(emBeta("suporte", new Date("2026-12-09T12:00:00-03:00"))).toBe(true);
    expect(emBeta("suporte", new Date("2027-01-07T12:00:00-03:00"))).toBe(true);
    expect(emBeta("suporte", new Date("2027-01-08T12:00:00-03:00"))).toBe(false);
  });

  it("todas as novidades têm data válida", () => {
    for (const n of Object.values(NOVIDADES)) expect(Number.isNaN(new Date(n.desde).getTime())).toBe(false);
  });
});
