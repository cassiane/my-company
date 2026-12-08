"use client";

import NextLink from "next/link";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Button, { type ButtonProps } from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/** Título da página com botões à direita (empilha no celular). */
export function Cabecalho({ titulo, children }: { titulo: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={1.5}
      sx={{ mb: 2, justifyContent: "space-between", alignItems: { xs: "stretch", sm: "center" } }}
    >
      <Typography variant="h1" component="h1" sx={{ overflowWrap: "anywhere" }}>{titulo}</Typography>
      {children && <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>{children}</Stack>}
    </Stack>
  );
}

export function BotaoLink({ href, children, ...props }: { href: string } & Omit<ButtonProps, "href">) {
  return (
    <Button component={NextLink} href={href} variant="contained" {...props}>
      {children}
    </Button>
  );
}

export function LinkTexto({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <MuiLink component={NextLink} href={href} underline="hover" sx={{ fontWeight: 500 }}>
      {children}
    </MuiLink>
  );
}

export function Situacao({ ativo, sim = "Ativo", nao = "Inativo" }: { ativo: boolean; sim?: string; nao?: string }) {
  return <Chip size="small" label={ativo ? sim : nao} color={ativo ? "success" : "default"} variant="outlined" />;
}

/** Caixa branca para formulários. */
export function Cartao({ children, maxWidth = 720 }: { children: React.ReactNode; maxWidth?: number | "none" }) {
  return (
    <Paper sx={{ p: { xs: 2, sm: 3 }, maxWidth: maxWidth === "none" ? undefined : maxWidth }}>{children}</Paper>
  );
}

export function Vazio({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ py: 4, textAlign: "center", color: "text.secondary" }}>{children}</Box>
  );
}

/** Cartão de número clicável da tela inicial. */
export function Indicador({ href, valor, rotulo }: { href: string; valor: React.ReactNode; rotulo: string }) {
  return (
    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
      <Card variant="outlined" sx={{ height: "100%" }}>
        <CardActionArea component={NextLink} href={href} sx={{ height: "100%" }}>
          <CardContent>
            <Typography sx={{ fontSize: "1.6rem", fontWeight: 700, overflowWrap: "anywhere" }}>{valor}</Typography>
            <Typography variant="body2" color="text.secondary">{rotulo}</Typography>
          </CardContent>
        </CardActionArea>
      </Card>
    </Grid>
  );
}
