"use client";

import { useState } from "react";
import Button from "@mui/material/Button";
import PictureAsPdf from "@mui/icons-material/PictureAsPdf";
import { formatarPercentual } from "@/lib/percentual";
import { formatarReais } from "@/lib/rateio";
import type { DadosRelatorio } from "./dados";

export function BotaoPdf({ dados }: { dados: DadosRelatorio }) {
  const [gerando, setGerando] = useState(false);

  async function gerar() {
    setGerando(true);
    try {
      const { jsPDF } = await import("jspdf");
      const { autoTable } = await import("jspdf-autotable");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const margem = 40;
      const r = dados.resultado;
      let y = margem;

      try {
        const resp = await fetch("/logo.png");
        const blob = await resp.blob();
        const url = await new Promise<string>((ok, erro) => {
          const leitor = new FileReader();
          leitor.onload = () => ok(String(leitor.result));
          leitor.onerror = erro;
          leitor.readAsDataURL(blob);
        });
        const largura = 150;
        doc.addImage(url, "PNG", doc.internal.pageSize.getWidth() - margem - largura, margem - 14, largura, largura * (365 / 900));
      } catch {
        // sem logo, o PDF sai igual
      }
      doc.setFontSize(16);
      doc.setTextColor(79, 25, 114);
      doc.text(dados.professor ? `Relatório do professor: ${dados.professor}` : "Relatório financeiro", margem, y);
      doc.setTextColor(0);
      y += 18;
      doc.setFontSize(10);
      doc.setTextColor(90);
      doc.text(`Período (mês de referência): ${dados.periodo}`, margem, y);
      y += 13;
      if (dados.turmasEscolhidas) {
        const linhas = doc.splitTextToSize(`Modalidades: ${dados.turmasEscolhidas.join(", ")}${dados.professor ? "" : " (saídas completas)"}`, 515);
        doc.text(linhas, margem, y);
        y += 13 * linhas.length;
      }
      doc.text(`Gerado em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`, margem, y);
      doc.setTextColor(0);
      y += 10;

      const continuar = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
      const titulo = (texto: string) => {
        doc.setFontSize(12);
        doc.text(texto, margem, y);
        y += 6;
      };
      const estilo = {
        margin: { left: margem, right: margem },
        styles: { fontSize: 9 },
        headStyles: { fillColor: [106, 44, 145] as [number, number, number] },
        footStyles: { fillColor: [243, 236, 247] as [number, number, number], textColor: 20, fontStyle: "bold" as const },
      };

      autoTable(doc, {
        ...estilo,
        startY: y + 8,
        head: [["Resumo", "Valor"]],
        body: dados.professor
          ? [["Total de entradas", formatarReais(r.totalEntradasCentavos)]]
          : [
              ["Total de entradas", formatarReais(r.totalEntradasCentavos)],
              ["Total de saídas", formatarReais(r.totalSaidasCentavos)],
              ["Saldo escola", formatarReais(dados.saldoEscolaCentavos)],
            ],
        columnStyles: { 1: { halign: "right" } },
      });
      y = continuar();

      if (dados.rateio) {
        const ra = dados.rateio;
        titulo("Rateio (% de cada professor sobre as modalidades dele; o resto é da Escola)");
        autoTable(doc, {
          ...estilo,
          startY: y,
          head: [["Professor / Escola", "%", "Valor"]],
          body: [
            ...ra.linhas.map((l) => [
              `${l.nome} (total das modalidades: ${formatarReais(l.baseCentavos)})` +
                l.modalidades.map((m) => `\n   ${m.nome}: ${formatarReais(m.valorCentavos)}`).join(""),
              formatarPercentual(l.percentual),
              formatarReais(l.valorCentavos),
            ]),
            ["Escola", formatarPercentual(ra.escolaPercentual), formatarReais(ra.escolaCentavos)],
          ],
          foot: [["Total de entradas", "", formatarReais(ra.totalCentavos)]],
          columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
        });
        y = continuar();
      }

      titulo("Entradas por modalidade");
      autoTable(doc, {
        ...estilo,
        startY: y,
        head: [["Modalidade", "Entradas", "Valor"]],
        body: dados.porTurma.map((t) => [t.turma, String(t.quantidade), formatarReais(t.valorCentavos)]),
        foot: [["Total", String(dados.entradas.length), formatarReais(r.totalEntradasCentavos)]],
        columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
      });
      y = continuar();

      titulo(`Entradas (${dados.entradas.length})`);
      autoTable(doc, {
        ...estilo,
        startY: y,
        head: [["Aluno / entrada", "Modalidade", "Mês ref.", "Valor"]],
        body: dados.entradas.map((e) => [e.aluno, e.turma, e.competencia, formatarReais(e.valorCentavos)]),
        foot: [["Total", "", "", formatarReais(r.totalEntradasCentavos)]],
        columnStyles: { 3: { halign: "right" } },
      });
      y = continuar();

      if (!dados.professor) {
        titulo(`Saídas (${dados.saidas.length})`);
        autoTable(doc, {
          ...estilo,
          startY: y,
          head: [["Data", "Descrição", "Categoria", "Valor"]],
          body: dados.saidas.map((s) => [s.data, s.descricao, s.categoria, formatarReais(s.valorCentavos)]),
          foot: [["Total", "", "", formatarReais(r.totalSaidasCentavos)]],
          columnStyles: { 3: { halign: "right" } },
        });
      }

      const nome = `relatorio-${dados.professor ? `${dados.professor}-` : ""}${dados.periodo.replace(/[^a-z0-9]+/gi, "-")}.pdf`;
      doc.save(nome);
    } finally {
      setGerando(false);
    }
  }

  return (
    <Button variant="outlined" startIcon={<PictureAsPdf />} onClick={gerar} disabled={gerando}>
      {gerando ? "Gerando PDF..." : "Baixar PDF"}
    </Button>
  );
}
