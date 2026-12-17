"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import InputBase from "@mui/material/InputBase";
import LinearProgress from "@mui/material/LinearProgress";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import Add from "@mui/icons-material/Add";
import ArrowBack from "@mui/icons-material/ArrowBack";
import ArrowForward from "@mui/icons-material/ArrowForward";
import Close from "@mui/icons-material/Close";
import ContentCopy from "@mui/icons-material/ContentCopy";
import ContentPaste from "@mui/icons-material/ContentPaste";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import Remove from "@mui/icons-material/Remove";
import Search from "@mui/icons-material/Search";
import {
  DIAS_SEMANA,
  conferirFaixas,
  corDaTurma,
  diaBr,
  hojeSP,
  lerHora,
  proximasAulas,
  somarMinutos,
  type Faixa,
} from "@/lib/agenda";
import { criarAulaRecorrente, criarModalidade } from "./actions";

type Turma = { id: string; nome: string; profissionalId: string | null; capacidade: number | null };
type Profissional = { id: string; nome: string };

const TOTAL_PASSOS = 5;
const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0]; // segunda a domingo
const DIAS_UTEIS = [1, 2, 3, 4, 5];
const NOME_DIA = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const FAIXA_PADRAO: Faixa = { inicio: "08:00", fim: "09:00" };

function umAnoAtras(hoje: string): string {
  const [a, m, d] = hoje.split("-");
  const dia = m === "02" && d === "29" ? "28" : d;
  return `${Number(a) - 1}-${m}-${dia}`;
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

/** Botão "Nova aula" da agenda + assistente em 5 passos para cadastrar aulas recorrentes. */
export function NovaAula({ turmas: turmasIniciais, profissionais }: { turmas: Turma[]; profissionais: Profissional[] }) {
  const [aberto, setAberto] = useState(false);
  const [chave, setChave] = useState(0); // recria o assistente limpo a cada abertura
  const [aviso, setAviso] = useState("");
  return (
    <>
      <Button
        variant="contained"
        startIcon={<Add />}
        onClick={() => {
          setChave((k) => k + 1);
          setAberto(true);
        }}
      >
        Nova aula
      </Button>
      {aberto && (
        <Assistente
          key={chave}
          turmasIniciais={turmasIniciais}
          profissionais={profissionais}
          onFechar={() => setAberto(false)}
          onSalvo={(n) => {
            setAberto(false);
            setAviso(n === 1 ? "Aula cadastrada na agenda." : `${n} horários cadastrados na agenda.`);
          }}
        />
      )}
      <Snackbar
        open={!!aviso}
        autoHideDuration={4000}
        onClose={() => setAviso("")}
        message={aviso}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </>
  );
}

function Assistente({
  turmasIniciais,
  profissionais,
  onFechar,
  onSalvo,
}: {
  turmasIniciais: Turma[];
  profissionais: Profissional[];
  onFechar: () => void;
  onSalvo: (criados: number) => void;
}) {
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down("sm"));
  const router = useRouter();
  const hoje = hojeSP();

  const [passo, setPasso] = useState(1);
  const [turmas, setTurmas] = useState(turmasIniciais);
  const [turma, setTurma] = useState<Turma | null>(null);
  const [instrutores, setInstrutores] = useState<string[]>([]);
  const [vagas, setVagas] = useState(0);
  const [vagasExp, setVagasExp] = useState(0);
  const [quinzenal, setQuinzenal] = useState(false);
  const [dias, setDias] = useState<Record<number, Faixa[]>>({});
  const [dataInicio, setDataInicio] = useState(umAnoAtras(hoje));
  const [temFim, setTemFim] = useState(false);
  const [dataFim, setDataFim] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();

  const problemaHorarios = conferirFaixas(dias);
  const problemaPeriodo = !dataInicio
    ? "Informe a data de início."
    : temFim && !dataFim
      ? "Informe a data de término."
      : temFim && dataFim < dataInicio
        ? "A data de término precisa ser depois da data de início."
        : null;

  const podeAvancar =
    passo === 2 ? instrutores.length > 0 : passo === 3 ? vagas > 0 : passo === 4 ? !problemaHorarios : passo === 5 ? !problemaPeriodo : false;
  const dicaRodape =
    passo === 2 && !podeAvancar
      ? "Selecione um instrutor para avançar"
      : passo === 3 && !podeAvancar
        ? "Informe o total de vagas para avançar"
        : passo === 4 && problemaHorarios
          ? problemaHorarios
          : passo === 5 && problemaPeriodo
            ? problemaPeriodo
            : "";

  function escolherTurma(t: Turma) {
    setTurma(t);
    if (instrutores.length === 0 && t.profissionalId) setInstrutores([t.profissionalId]);
    if (vagas === 0 && t.capacidade) setVagas(t.capacidade);
    setPasso(2);
  }

  function salvar() {
    if (!turma) return;
    setErro("");
    iniciar(async () => {
      const r = await criarAulaRecorrente({
        turmaId: turma.id,
        instrutorIds: instrutores,
        vagas,
        vagasExperimentais: vagasExp,
        quinzenal,
        dataInicio,
        dataFim: temFim ? dataFim : null,
        dias,
      });
      if (r.erro) {
        setErro(r.erro);
        return;
      }
      router.refresh();
      onSalvo(r.criados ?? 0);
    });
  }

  const titulos: Record<number, [string, string]> = {
    1: ["Modalidade", "Selecione ou crie uma modalidade"],
    2: ["Instrutor", "Selecione um ou mais instrutores"],
    3: ["Vagas", "Especifique o número de vagas"],
    4: ["Horários", "Selecione os horários dessa modalidade"],
    5: ["Período", "Qual o período de vigência dessa modalidade?"],
  };

  return (
    <Dialog
      open
      onClose={onFechar}
      fullScreen={celular}
      fullWidth
      maxWidth="sm"
      aria-labelledby="nova-aula-titulo"
      slotProps={{ paper: { sx: { display: "flex", flexDirection: "column", ...(celular ? {} : { height: "min(860px, 92vh)" }) } } }}
    >
      {/* Cabeçalho: voltar, título e fechar */}
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", px: 2, pt: 2, pb: 1.5 }}>
        {passo > 1 && (
          <IconButton
            aria-label="Voltar"
            onClick={() => setPasso((p) => p - 1)}
            sx={{ bgcolor: "text.primary", color: "background.paper", "&:hover": { bgcolor: "text.secondary" } }}
          >
            <ArrowBack />
          </IconButton>
        )}
        <Typography id="nova-aula-titulo" variant="h5" component="h2" sx={{ flex: 1, fontWeight: 600 }}>
          Nova Aula
        </Typography>
        <IconButton
          aria-label="Fechar"
          onClick={onFechar}
          sx={{ bgcolor: "text.primary", color: "background.paper", "&:hover": { bgcolor: "text.secondary" } }}
        >
          <Close />
        </IconButton>
      </Stack>
      <LinearProgress variant="determinate" value={(passo / TOTAL_PASSOS) * 100} aria-label={`Passo ${passo} de ${TOTAL_PASSOS}`} />

      {/* Título do passo */}
      <Stack direction="row" spacing={1.25} sx={{ px: 2, pt: 2, pb: 1.5, alignItems: "flex-start" }}>
        <Avatar sx={{ width: 26, height: 26, fontSize: 14, fontWeight: 700, bgcolor: "text.primary", mt: 0.25 }}>{passo}</Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" component="h3" sx={{ lineHeight: 1.3 }}>{titulos[passo][0]}</Typography>
          <Typography variant="body2" color="text.secondary">{titulos[passo][1]}</Typography>
        </Box>
      </Stack>

      <Box sx={{ flex: 1, overflowY: "auto", px: 2, pb: 2 }}>
        {passo === 1 && <PassoModalidade turmas={turmas} onCriada={(t) => { setTurmas((l) => [...l, t]); escolherTurma(t); }} onEscolher={escolherTurma} />}
        {passo === 2 && <PassoInstrutor profissionais={profissionais} selecionados={instrutores} onMudar={setInstrutores} />}
        {passo === 3 && <PassoVagas vagas={vagas} setVagas={(v) => { setVagas(v); setVagasExp((e) => Math.min(e, v)); }} vagasExp={vagasExp} setVagasExp={setVagasExp} />}
        {passo === 4 && <PassoHorarios quinzenal={quinzenal} setQuinzenal={setQuinzenal} dias={dias} setDias={setDias} />}
        {passo === 5 && (
          <PassoPeriodo
            hoje={hoje}
            dataInicio={dataInicio}
            setDataInicio={setDataInicio}
            temFim={temFim}
            setTemFim={setTemFim}
            dataFim={dataFim}
            setDataFim={setDataFim}
            resumo={{ turma: turma?.nome ?? "", instrutores: profissionais.filter((p) => instrutores.includes(p.id)).map((p) => p.nome), vagas, vagasExp, quinzenal, dias }}
          />
        )}
        {erro && <Alert severity="error" sx={{ mt: 2 }}>{erro}</Alert>}
      </Box>

      {passo > 1 && (
        <Box sx={{ px: 2, pt: 1, pb: 2, borderTop: 1, borderColor: "divider" }}>
          {dicaRodape && (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", mb: 1 }}>{dicaRodape}</Typography>
          )}
          <Button
            fullWidth
            size="large"
            variant="contained"
            disabled={!podeAvancar || salvando}
            onClick={() => (passo === TOTAL_PASSOS ? salvar() : setPasso((p) => p + 1))}
            sx={{ borderRadius: 99, py: 1.25 }}
          >
            {passo === TOTAL_PASSOS ? (salvando ? "Salvando…" : "Salvar aulas") : "Avançar"}
          </Button>
        </Box>
      )}
    </Dialog>
  );
}

/* ---------- Passo 1: modalidade (turma) ---------- */

function PassoModalidade({ turmas, onEscolher, onCriada }: { turmas: Turma[]; onEscolher: (t: Turma) => void; onCriada: (t: Turma) => void }) {
  const [busca, setBusca] = useState("");
  const [criando, setCriando] = useState(false);
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const lista = useMemo(() => {
    const b = busca.trim().toLocaleLowerCase("pt-BR");
    return turmas
      .filter((t) => !b || t.nome.toLocaleLowerCase("pt-BR").includes(b))
      .sort((a, c) => a.nome.localeCompare(c.nome, "pt-BR"));
  }, [busca, turmas]);

  function criar() {
    setErro("");
    iniciar(async () => {
      const r = await criarModalidade(nome);
      if (r.erro || !r.turma) setErro(r.erro ?? "Não foi possível criar.");
      else onCriada(r.turma);
    });
  }

  return (
    <>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Buscar modalidade"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }, htmlInput: { "aria-label": "Buscar modalidade" } }}
        />
        <IconButton
          aria-label="Criar modalidade"
          title="Criar modalidade"
          onClick={() => { setCriando((c) => !c); setNome(busca); }}
          sx={{ bgcolor: "action.hover" }}
        >
          <Add />
        </IconButton>
      </Stack>
      {criando && (
        <Paper variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <TextField
              autoFocus
              fullWidth
              size="small"
              label="Nome da nova modalidade"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && nome.trim()) criar(); }}
            />
            <Button variant="contained" disabled={!nome.trim() || pendente} onClick={criar} sx={{ flexShrink: 0 }}>
              Criar
            </Button>
          </Stack>
          {erro && <Alert severity="error" sx={{ mt: 1 }}>{erro}</Alert>}
        </Paper>
      )}
      {lista.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: "center", py: 3 }}>
          Nenhuma modalidade encontrada. Use o + para criar.
        </Typography>
      ) : (
        <List disablePadding>
          {lista.map((t) => (
            <ListItemButton
              key={t.id}
              onClick={() => onEscolher(t)}
              sx={{ mb: 1, borderRadius: 2, bgcolor: "action.hover", borderLeft: 4, borderLeftColor: corDaTurma(t.id) }}
            >
              <ListItemText primary={t.nome} slotProps={{ primary: { sx: { overflowWrap: "anywhere" } } }} />
              <ArrowForward fontSize="small" sx={{ color: "text.secondary", ml: 1 }} />
            </ListItemButton>
          ))}
        </List>
      )}
    </>
  );
}

/* ---------- Passo 2: instrutores ---------- */

function PassoInstrutor({ profissionais, selecionados, onMudar }: { profissionais: Profissional[]; selecionados: string[]; onMudar: (ids: string[]) => void }) {
  const [busca, setBusca] = useState("");
  const b = busca.trim().toLocaleLowerCase("pt-BR");
  const lista = profissionais.filter((p) => !b || p.nome.toLocaleLowerCase("pt-BR").includes(b));
  const alternar = (id: string) => onMudar(selecionados.includes(id) ? selecionados.filter((x) => x !== id) : [...selecionados, id]);
  return (
    <>
      <TextField
        fullWidth
        size="small"
        placeholder="Buscar por instrutor"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        sx={{ mb: 1.5 }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }, htmlInput: { "aria-label": "Buscar por instrutor" } }}
      />
      {lista.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: "center", py: 3 }}>
          Nenhum profissional encontrado. Cadastre os instrutores em Profissionais.
        </Typography>
      ) : (
        <List disablePadding>
          {lista.map((p) => {
            const marcado = selecionados.includes(p.id);
            return (
              <ListItemButton
                key={p.id}
                onClick={() => alternar(p.id)}
                selected={marcado}
                sx={{ mb: 1, borderRadius: 2, bgcolor: marcado ? undefined : "action.hover", gap: 1.5 }}
              >
                <Avatar sx={{ width: 36, height: 36, fontSize: 14, bgcolor: corDaTurma(p.id) }}>{iniciais(p.nome)}</Avatar>
                <ListItemText primary={p.nome} slotProps={{ primary: { sx: { textTransform: "uppercase", overflowWrap: "anywhere" } } }} />
                <Checkbox edge="end" checked={marcado} tabIndex={-1} slotProps={{ input: { "aria-label": p.nome } }} />
              </ListItemButton>
            );
          })}
        </List>
      )}
    </>
  );
}

/* ---------- Passo 3: vagas ---------- */

function Contador({ valor, onMudar, max, rotulo }: { valor: number; onMudar: (v: number) => void; max?: number; rotulo: string }) {
  const limitar = (v: number) => Math.max(0, Math.min(max ?? 999, Number.isFinite(v) ? Math.floor(v) : 0));
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center", justifyContent: "center" }}>
      <IconButton aria-label={`Diminuir ${rotulo}`} disabled={valor <= 0} onClick={() => onMudar(limitar(valor - 1))} sx={{ border: 1, borderColor: "divider", borderRadius: 2 }}>
        <Remove />
      </IconButton>
      <InputBase
        value={String(valor)}
        onChange={(e) => onMudar(limitar(Number(e.target.value.replace(/\D/g, "") || 0)))}
        inputProps={{ inputMode: "numeric", "aria-label": rotulo, style: { textAlign: "center" } }}
        sx={{ width: 72, fontSize: "2rem", fontWeight: 500 }}
      />
      <IconButton aria-label={`Aumentar ${rotulo}`} disabled={max !== undefined && valor >= max} onClick={() => onMudar(limitar(valor + 1))} sx={{ border: 1, borderColor: "divider", borderRadius: 2 }}>
        <Add />
      </IconButton>
    </Stack>
  );
}

function PassoVagas({ vagas, setVagas, vagasExp, setVagasExp }: { vagas: number; setVagas: (v: number) => void; vagasExp: number; setVagasExp: (v: number) => void }) {
  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 2.5, textAlign: "center" }}>
        <Typography sx={{ fontWeight: 600 }}>Total de Vagas</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Quantas vagas serão disponibilizadas ao todo?</Typography>
        <Contador valor={vagas} onMudar={setVagas} rotulo="total de vagas" />
      </Paper>
      <Paper variant="outlined" sx={{ p: 2.5, textAlign: "center" }}>
        <Typography sx={{ fontWeight: 600 }}>Vagas para Aulas Experimentais</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Das vagas disponíveis, quantas poderão ser ocupadas por aulas experimentais?
        </Typography>
        <Contador valor={vagasExp} onMudar={setVagasExp} max={vagas} rotulo="vagas experimentais" />
      </Paper>
    </Stack>
  );
}

/* ---------- Passo 4: horários ---------- */

function CampoHora({ valor, onMudar, rotulo }: { valor: string; onMudar: (v: string) => void; rotulo: string }) {
  // Texto "HH:MM" (sem o relógio do navegador, que muda de formato conforme o aparelho).
  const [digitado, setDigitado] = useState<string | null>(null);
  const confirmar = () => {
    if (digitado !== null) {
      const h = lerHora(digitado);
      if (h) onMudar(h);
      setDigitado(null);
    }
  };
  return (
    <Stack direction="row" sx={{ alignItems: "center", minWidth: 0 }}>
      <IconButton size="small" aria-label={`${rotulo}: 15 minutos antes`} onClick={() => onMudar(somarMinutos(valor, -15))} sx={{ bgcolor: "action.hover" }}>
        <Remove fontSize="small" />
      </IconButton>
      <InputBase
        value={digitado ?? valor}
        onChange={(e) => setDigitado(e.target.value.replace(/[^\d:h]/g, "").slice(0, 5))}
        onBlur={confirmar}
        onKeyDown={(e) => { if (e.key === "Enter") confirmar(); }}
        inputProps={{ "aria-label": rotulo, inputMode: "numeric", placeholder: "00:00" }}
        sx={{ flex: 1, minWidth: 0, mx: 0.5, fontSize: "1.05rem", "& input": { textAlign: "center", px: 0 } }}
      />
      <IconButton size="small" aria-label={`${rotulo}: 15 minutos depois`} onClick={() => onMudar(somarMinutos(valor, 15))} sx={{ bgcolor: "action.hover" }}>
        <Add fontSize="small" />
      </IconButton>
    </Stack>
  );
}

function PassoHorarios({
  quinzenal,
  setQuinzenal,
  dias,
  setDias,
}: {
  quinzenal: boolean;
  setQuinzenal: (q: boolean) => void;
  dias: Record<number, Faixa[]>;
  setDias: (f: (d: Record<number, Faixa[]>) => Record<number, Faixa[]>) => void;
}) {
  const [copiado, setCopiado] = useState<Faixa[] | null>(null);
  const escolhidos = ORDEM_DIAS.filter((d) => d in dias);
  const todos = escolhidos.length === 7;
  const uteis = DIAS_UTEIS.every((d) => d in dias) && !(0 in dias) && !(6 in dias);

  // Ao marcar vários dias de uma vez, eles recebem os horários do primeiro dia já preenchido.
  const modelo = (): Faixa[] => (escolhidos.length ? dias[escolhidos[0]] : [FAIXA_PADRAO]).map((f) => ({ ...f }));

  function marcarGrupo(grupo: number[], marcar: boolean) {
    const base = modelo();
    setDias((atual) => {
      const novo: Record<number, Faixa[]> = {};
      if (marcar) for (const d of grupo) novo[d] = atual[d] ?? base.map((f) => ({ ...f }));
      else for (const [d, f] of Object.entries(atual)) if (!grupo.includes(Number(d))) novo[Number(d)] = f;
      return novo;
    });
  }

  function alternarDia(d: number) {
    setDias((atual) => {
      const novo = { ...atual };
      if (d in novo) delete novo[d];
      else novo[d] = [{ ...FAIXA_PADRAO }];
      return novo;
    });
  }

  const mudarFaixas = (d: number, f: (l: Faixa[]) => Faixa[]) => setDias((atual) => ({ ...atual, [d]: f(atual[d] ?? []) }));

  return (
    <>
      <Stack direction="row" spacing={2} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", py: 1, mb: 1.5 }} useFlexGap>
        <Typography color="text.secondary">Repetir</Typography>
        <ToggleButtonGroup exclusive size="small" color="primary" value={quinzenal ? "q" : "s"} onChange={(_, v) => v && setQuinzenal(v === "q")}>
          <ToggleButton value="s" sx={{ px: 2 }}>Semanalmente</ToggleButton>
          <ToggleButton value="q" sx={{ px: 2 }}>Quinzenalmente</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      <Stack spacing={1}>
        <Paper variant="outlined" sx={{ px: 1.5, py: 0.5 }}>
          <FormControlLabel control={<Checkbox checked={todos} onChange={(e) => marcarGrupo(ORDEM_DIAS, e.target.checked)} />} label="Todos os dias" />
        </Paper>
        <Paper variant="outlined" sx={{ px: 1.5, py: 0.5 }}>
          <FormControlLabel
            control={<Checkbox checked={uteis} onChange={(e) => (e.target.checked ? marcarGrupoUteis() : marcarGrupo(DIAS_UTEIS, false))} />}
            label="Dias úteis"
          />
        </Paper>
        {ORDEM_DIAS.map((d) => {
          const ativo = d in dias;
          return (
            <Paper key={d} variant="outlined" sx={{ px: 1.5, py: 0.5, borderColor: ativo ? "text.primary" : undefined }}>
              <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", columnGap: 1 }}>
                <FormControlLabel control={<Checkbox checked={ativo} onChange={() => alternarDia(d)} />} label={NOME_DIA[d]} sx={{ flex: 1, mr: 0 }} />
                {ativo && (
                  <Stack direction="row" spacing={1} sx={{ py: 0.5 }}>
                    <Button size="small" variant="outlined" startIcon={<ContentCopy />} onClick={() => setCopiado(dias[d].map((f) => ({ ...f })))} sx={{ borderRadius: 99 }}>
                      Copiar
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<ContentPaste />}
                      disabled={!copiado}
                      onClick={() => copiado && mudarFaixas(d, () => copiado.map((f) => ({ ...f })))}
                      sx={{ borderRadius: 99 }}
                    >
                      Colar
                    </Button>
                  </Stack>
                )}
              </Stack>
              {ativo && (
                <Box sx={{ pb: 1.5 }}>
                  {dias[d].map((f, i) => (
                    <Box key={i} sx={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", columnGap: 1, alignItems: "end", mb: 1 }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block", textAlign: "center" }}>Início</Typography>
                        <CampoHora rotulo={`Início ${NOME_DIA[d]} ${i + 1}`} valor={f.inicio} onMudar={(v) => mudarFaixas(d, (l) => l.map((x, j) => (j === i ? { ...x, inicio: v } : x)))} />
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block", textAlign: "center" }}>Fim</Typography>
                        <CampoHora rotulo={`Fim ${NOME_DIA[d]} ${i + 1}`} valor={f.fim} onMudar={(v) => mudarFaixas(d, (l) => l.map((x, j) => (j === i ? { ...x, fim: v } : x)))} />
                      </Box>
                      <IconButton aria-label={`Excluir horário ${i + 1} de ${NOME_DIA[d]}`} onClick={() => mudarFaixas(d, (l) => l.filter((_, j) => j !== i))}>
                        <DeleteOutline />
                      </IconButton>
                    </Box>
                  ))}
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() =>
                      mudarFaixas(d, (l) => {
                        const ultima = l[l.length - 1];
                        return [...l, ultima ? { inicio: ultima.fim, fim: somarMinutos(ultima.fim, 60) } : { ...FAIXA_PADRAO }];
                      })
                    }
                    sx={{ borderRadius: 99, mt: 0.5 }}
                  >
                    Adicionar horário
                  </Button>
                </Box>
              )}
            </Paper>
          );
        })}
      </Stack>
    </>
  );

  // "Dias úteis" marca de segunda a sexta (e desmarca sábado e domingo).
  function marcarGrupoUteis() {
    const base = modelo();
    setDias((atual) => {
      const novo: Record<number, Faixa[]> = {};
      for (const d of DIAS_UTEIS) novo[d] = atual[d] ?? base.map((f) => ({ ...f }));
      return novo;
    });
  }
}

/* ---------- Passo 5: período ---------- */

function PassoPeriodo({
  hoje,
  dataInicio,
  setDataInicio,
  temFim,
  setTemFim,
  dataFim,
  setDataFim,
  resumo,
}: {
  hoje: string;
  dataInicio: string;
  setDataInicio: (v: string) => void;
  temFim: boolean;
  setTemFim: (v: boolean) => void;
  dataFim: string;
  setDataFim: (v: string) => void;
  resumo: { turma: string; instrutores: string[]; vagas: number; vagasExp: number; quinzenal: boolean; dias: Record<number, Faixa[]> };
}) {
  const diasOrdenados = ORDEM_DIAS.filter((d) => d in resumo.dias);
  // Para quinzenal, mostra as próximas datas do primeiro dia escolhido (a contagem começa na semana da data de início).
  const exemplo =
    resumo.quinzenal && diasOrdenados.length && dataInicio
      ? proximasAulas(
          { id: "", turmaId: "", diaSemana: diasOrdenados[0], horaInicio: "", horaFim: null, quinzenal: true, dataInicio: new Date(`${dataInicio}T00:00:00Z`) },
          hoje,
          3,
        )
      : [];
  return (
    <Stack spacing={2}>
      <Alert severity="info" icon={false} sx={{ textAlign: "center" }}>
        Para facilitar o registro retroativo, configuramos a data de início para 1 ano atrás. Você pode configurar esta data manualmente abaixo.
      </Alert>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={2}>
          <TextField type="date" label="Data de início" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} fullWidth />
          <FormControlLabel control={<Checkbox checked={temFim} onChange={(e) => setTemFim(e.target.checked)} />} label="Definir data de término" />
          {temFim && (
            <TextField type="date" label="Data de término" value={dataFim} onChange={(e) => setDataFim(e.target.value)} fullWidth slotProps={{ htmlInput: { min: dataInicio } }} />
          )}
          {exemplo.length > 0 && (
            <Typography variant="body2" color="text.secondary">
              Quinzenal: próximas aulas de {NOME_DIA[diasOrdenados[0]].toLowerCase()} em {exemplo.map((d) => diaBr(d).slice(0, 5)).join(", ")}. Para mudar a semana, ajuste a data de início.
            </Typography>
          )}
        </Stack>
      </Paper>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography sx={{ fontWeight: 600, mb: 1 }}>Resumo</Typography>
        <Stack spacing={0.5}>
          <Linha rotulo="Modalidade" valor={resumo.turma} />
          <Linha rotulo={resumo.instrutores.length > 1 ? "Instrutores" : "Instrutor"} valor={resumo.instrutores.join(", ")} />
          <Linha rotulo="Vagas" valor={`${resumo.vagas}${resumo.vagasExp ? ` (${resumo.vagasExp} para experimentais)` : ""}`} />
          <Linha rotulo="Repetir" valor={resumo.quinzenal ? "Quinzenalmente" : "Semanalmente"} />
          {diasOrdenados.map((d) => (
            <Linha key={d} rotulo={DIAS_SEMANA[d]} valor={resumo.dias[d].map((f) => `${f.inicio}–${f.fim}`).join(", ")} />
          ))}
        </Stack>
      </Paper>
    </Stack>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between" }}>
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>{rotulo}</Typography>
      <Typography variant="body2" sx={{ textAlign: "right", overflowWrap: "anywhere" }}>{valor}</Typography>
    </Stack>
  );
}
