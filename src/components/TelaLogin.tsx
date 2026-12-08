import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

export function TelaLogin({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", p: 2 }}>
      <Paper sx={{ p: { xs: 3, sm: 4 }, width: "100%", maxWidth: 400 }}>
        <Typography variant="h1" component="h1" sx={{ textAlign: "center", mb: 3 }}>{titulo}</Typography>
        {children}
      </Paper>
    </Box>
  );
}
