"use client";

import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { ptBR } from "@mui/material/locale";

const theme = createTheme(
  {
    palette: {
      // Cores do logo da Passo a Passo
      primary: { main: "#6a2c91", dark: "#4f1972", light: "#9b6bb8", contrastText: "#ffffff" },
      secondary: { main: "#c38bd2", dark: "#7b419c", contrastText: "#2b0d40" },
      background: { default: "#f8f5fb" },
      text: { primary: "#2b1d36", secondary: "#6f6678" },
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
