import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

export function TelaLogin({ titulo, children }: { titulo?: string; children: React.ReactNode }) {
  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", p: 2 }}>
      <Paper sx={{ p: { xs: 3, sm: 4 }, width: "100%", maxWidth: 400 }}>
        <Box
          component="img"
          src="/logo.png"
          alt="Passo a Passo – Escola de Dança e Ginástica"
          sx={{ display: "block", width: "100%", maxWidth: 320, height: "auto", mx: "auto", mb: 2 }}
        />
        {titulo && <Typography variant="h1" component="h1" sx={{ textAlign: "center", mb: 3, color: "primary.dark" }}>{titulo}</Typography>}
        {children}
      </Paper>
    </Box>
  );
}
