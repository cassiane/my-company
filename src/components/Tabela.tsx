"use client";

import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableFooter from "@mui/material/TableFooter";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

export interface Coluna {
  titulo: string;
  direita?: boolean;
  /** Esconde a coluna em telas pequenas. */
  esconderNoCelular?: boolean;
}

function exibicao(c: Coluna) {
  return c.esconderNoCelular ? { display: { xs: "none", md: "table-cell" } } : undefined;
}

/**
 * Tabela padrão: rola na horizontal se não couber e esconde colunas
 * secundárias no celular.
 */
export function Tabela({
  colunas,
  linhas,
  vazio,
  rodape,
}: {
  colunas: Coluna[];
  linhas: React.ReactNode[][];
  vazio: string;
  rodape?: React.ReactNode[];
}) {
  return (
    <TableContainer component={Paper}>
      <Table size="small">
        <TableHead>
          <TableRow>
            {colunas.map((c, i) => (
              <TableCell key={i} align={c.direita ? "right" : "left"} sx={exibicao(c)}>{c.titulo}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {linhas.length === 0 && (
            <TableRow>
              <TableCell colSpan={colunas.length} align="center" sx={{ py: 4, color: "text.secondary" }}>{vazio}</TableCell>
            </TableRow>
          )}
          {linhas.map((linha, i) => (
            <TableRow key={i} hover>
              {linha.map((cel, j) => (
                <TableCell
                  key={j}
                  align={colunas[j]?.direita ? "right" : "left"}
                  sx={{ ...exibicao(colunas[j] ?? { titulo: "" }), ...(colunas[j]?.direita && { whiteSpace: "nowrap" }) }}
                >
                  {cel}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
        {rodape && linhas.length > 0 && (
          <TableFooter>
            <TableRow>
              {rodape.map((cel, j) => (
                <TableCell
                  key={j}
                  align={colunas[j]?.direita ? "right" : "left"}
                  sx={{ ...exibicao(colunas[j] ?? { titulo: "" }), fontWeight: 700, color: "text.primary", fontSize: "0.875rem", whiteSpace: "nowrap" }}
                >
                  {cel}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </TableContainer>
  );
}
