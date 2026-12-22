"use client";

import HowToRegOutlined from "@mui/icons-material/HowToRegOutlined";
import { useState } from "react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import MenuIcon from "@mui/icons-material/Menu";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import BadgeOutlined from "@mui/icons-material/BadgeOutlined";
import TrendingUp from "@mui/icons-material/TrendingUp";
import TrendingDown from "@mui/icons-material/TrendingDown";
import AssessmentOutlined from "@mui/icons-material/AssessmentOutlined";
import SendOutlined from "@mui/icons-material/SendOutlined";
import ManageAccountsOutlined from "@mui/icons-material/ManageAccountsOutlined";
import Logout from "@mui/icons-material/Logout";
import SupportAgentOutlined from "@mui/icons-material/SupportAgentOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import { SeloBeta } from "./SeloBeta";
import type { Novidade } from "@/lib/novidades";

const LARGURA_MENU = 232;

type Item = { href: string; texto: string; icone: React.ReactNode; novidade?: Novidade };

export function AppShell({
  nome,
  papelNome,
  financeiro,
  admin,
  aluno = false,
  sair,
  children,
}: {
  nome: string;
  papelNome: string;
  financeiro: boolean;
  admin: boolean;
  /** Área do aluno: menu próprio, sem nada da equipe. */
  aluno?: boolean;
  sair: () => Promise<void>;
  children: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const caminho = usePathname();

  const itens: Item[] = aluno ? [
    { href: "/aluno", texto: "Início", icone: <HomeOutlined />, novidade: "inicioAluno" },
    { href: "/aluno/aulas", texto: "Minhas aulas", icone: <CalendarMonthOutlined />, novidade: "areaAluno" },
    { href: "/aluno/comprovantes", texto: "Comprovantes", icone: <ReceiptLongOutlined /> },
  ] : [
    { href: "/", texto: "Início", icone: <HomeOutlined />, ...(!financeiro && { novidade: "inicioProfessor" as const }) },
    { href: "/agenda", texto: "Agenda", icone: <CalendarMonthOutlined />, novidade: "agenda" },
    ...(financeiro
      ? [
          { href: "/alunos", texto: "Alunos", icone: <SchoolOutlined /> },
          { href: "/turmas", texto: "Modalidades", icone: <GroupsOutlined /> },
          { href: "/matriculas", texto: "Matrículas", icone: <HowToRegOutlined />, novidade: "matriculas" as const },
          { href: "/profissionais", texto: "Profissionais", icone: <BadgeOutlined /> },
          { href: "/entradas", texto: "Entradas", icone: <TrendingUp /> },
          { href: "/saidas", texto: "Saídas", icone: <TrendingDown /> },
          { href: "/relatorio", texto: "Relatório", icone: <AssessmentOutlined /> },
          { href: "/relatorios", texto: "Relatórios enviados", icone: <SendOutlined />, novidade: "relatorios" as const },
        ]
      : []),
    ...(!financeiro ? [{ href: "/relatorios", texto: "Relatórios", icone: <AssessmentOutlined />, novidade: "relatorios" as const }] : []),
    ...(admin ? [{ href: "/usuarios", texto: "Acessos", icone: <ManageAccountsOutlined /> }] : []),
    ...(financeiro ? [{ href: "/suporte", texto: "Suporte", icone: <SupportAgentOutlined />, novidade: "suporte" as const }] : []),
  ];
  const inicio = aluno ? "/aluno" : "/";

  const ativo = (href: string) => (href === "/" || href === "/aluno" ? caminho === href : caminho === href || caminho.startsWith(`${href}/`));

  const menu = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Box component={NextLink} href={inicio} onClick={() => setAberto(false)} sx={{ display: "block", px: 2, py: 1.5 }}>
        <Box component="img" src="/logo.png" alt="Passo a Passo – Escola de Dança e Ginástica" sx={{ display: "block", width: "100%", height: "auto" }} />
      </Box>
      <Divider />
      <List sx={{ flex: 1 }}>
        {itens.map((i) => (
          <ListItemButton
            key={i.href}
            component={NextLink}
            href={i.href}
            selected={ativo(i.href)}
            onClick={() => setAberto(false)}
            sx={{ mx: 1, borderRadius: 2 }}
          >
            <ListItemIcon sx={{ minWidth: 38 }}>{i.icone}</ListItemIcon>
            <ListItemText primary={i.texto} />
            {i.novidade && <SeloBeta novidade={i.novidade} />}
          </ListItemButton>
        ))}
      </List>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{nome}</Typography>
        <Typography variant="caption" color="text.secondary">{papelNome}</Typography>
        <form action={sair}>
          <Button type="submit" fullWidth variant="outlined" size="small" startIcon={<Logout />} sx={{ mt: 1.5 }}>
            Sair
          </Button>
        </form>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <AppBar position="fixed" color="inherit" elevation={0} sx={{ display: { md: "none" }, borderBottom: 1, borderColor: "divider" }}>
        <Toolbar>
          <IconButton edge="start" onClick={() => setAberto(true)} aria-label="Abrir menu" sx={{ mr: 1 }}>
            <MenuIcon />
          </IconButton>
          <Box component={NextLink} href={inicio} sx={{ display: "flex", alignItems: "center", minWidth: 0 }}>
            <Box component="img" src="/logo.png" alt="Passo a Passo – Escola de Dança e Ginástica" sx={{ display: "block", height: 44, width: "auto", maxWidth: "100%" }} />
          </Box>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: LARGURA_MENU }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={aberto}
          onClose={() => setAberto(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ display: { xs: "block", md: "none" }, "& .MuiDrawer-paper": { width: LARGURA_MENU } }}
        >
          {menu}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{ display: { xs: "none", md: "block" }, "& .MuiDrawer-paper": { width: LARGURA_MENU, boxSizing: "border-box" } }}
        >
          {menu}
        </Drawer>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, width: { md: `calc(100% - ${LARGURA_MENU}px)` } }}>
        <Toolbar sx={{ display: { md: "none" } }} />
        <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 } }}>
          {children}
        </Container>
      </Box>
    </Box>
  );
}
