"use client";

import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { ptBR } from "@mui/material/locale";

const theme = createTheme(
  {
    palette: {
      primary: { main: "#2f6fed" },
      background: { default: "#f6f7f9" },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      h1: { fontSize: "1.6rem", fontWeight: 700 },
      h2: { fontSize: "1.3rem", fontWeight: 700 },
      h3: { fontSize: "1.1rem", fontWeight: 600 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      // Rótulo sempre no alto: evita o rótulo ficar por cima do valor
      // (listas com valor inicial, datas etc.).
      MuiTextField: {
        defaultProps: {
          fullWidth: true,
          size: "small",
          slotProps: { inputLabel: { shrink: true }, select: { displayEmpty: true } },
        },
      },
      MuiPaper: { defaultProps: { variant: "outlined" } },
      MuiTableCell: { styleOverrides: { head: { fontWeight: 600, whiteSpace: "nowrap" } } },
    },
  },
  ptBR,
);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
