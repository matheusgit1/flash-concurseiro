import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import { useLocalSearchParams, useRouter, useTheme } from "expo-router";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import {
  Alert, ScrollView, StyleSheet, Text,
  TouchableOpacity, View, useColorScheme
} from "react-native";
import { Colors, Fonts, Spacing } from "../constants/theme";
import { buscarConcursoPorId, listarPerguntasDoConcurso } from "../services/firestoreService";
import { Concurso, Pergunta, RelatorioQuiz, RespostaUsuario } from "../types";


type Modo = "menu" | "quiz" | "flashcard" | "relatorio";

const embaralhar = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export default function Explore() {
  const { concursoId } = useLocalSearchParams<{ concursoId: string }>();
  const router = useRouter();
   const scheme = useColorScheme() ?? 'light';
  const palette = Colors[scheme];
  const { colors, dark } = useTheme();

 const corTaxa = (t: number) =>
    t >= 0.8 ? "#1f9d55" : t >= 0.5 ? "#d68910" : "#c0392b";


  const [loading, setLoading] = useState(true);
  const [cargos, setCargos] = useState<string[]>([]);
  const [cargoSelecionado, setCargoSelecionado] = useState<string>("");
  const [perguntasBase, setPerguntasBase] = useState<Pergunta[]>([]);

  const [perguntas, setPerguntas] = useState<Pergunta[]>([]);
  const [indice, setIndice] = useState(0);
  const [modo, setModo] = useState<Modo>("menu");

  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [respondida, setRespondida] = useState(false);
  const [respostas, setRespostas] = useState<RespostaUsuario[]>([]);
  const [mostrarRespostaFlash, setMostrarRespostaFlash] = useState(false);

  const [concurso, setConcurso] = useState<Concurso | null>(null);
  const [nivelSelecionado, setNivelSelecionado] = useState<string>("");

  // Carrega concurso + perguntas (só por concursoId, sem índice composto)
  useEffect(() => {
    if (!concursoId) return;
    setLoading(true);
    Promise.all([
      buscarConcursoPorId(concursoId),
      listarPerguntasDoConcurso(concursoId),
    ])
      .then(([concurso, perguntas]) => {
        setPerguntasBase(perguntas);
        const doConcurso = concurso?.cargos ?? [];
        const dasPerguntas = Array.from(new Set(perguntas.map((p) => p.cargo)));
        const uniao = Array.from(new Set([...doConcurso, ...dasPerguntas]));
        setCargos(uniao);
        
      })
      .catch((e) => console.error("Erro ao carregar:", e))
      .finally(() => setLoading(false));
  }, [concursoId]);

  const iniciar = (tipo: "quiz" | "flashcard") => {
    if (!cargoSelecionado) {
      Alert.alert("Selecione um cargo");
      return;
    }
    const filtradas = perguntasBase.filter((p) => p.cargo === cargoSelecionado);
    if (filtradas.length === 0) {
      Alert.alert("Nenhuma pergunta para esse cargo");
      return;
    }
    setPerguntas(embaralhar(filtradas));
    setIndice(0);
    setRespostas([]);
    setSelecionada(null);
    setRespondida(false);
    setMostrarRespostaFlash(false);
    setModo(tipo);
  };

  const responderQuiz = (pergunta: Pergunta, letra: string) => {
    if (respondida) return;
    const acertou = letra === pergunta.respostaCorreta;
    setSelecionada(letra);
    setRespondida(true);
    setRespostas((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        perguntaId: pergunta.id,
        concursoId: concursoId!,
        disciplina: pergunta.disciplina,
        materia: pergunta.materia,
        cargo: pergunta.cargo,
        nivel: pergunta.nivel,
        correta: acertou,
        respondidaEm: Date.now(),
      },
    ]);
  };

  const proxima = () => {
    setSelecionada(null);
    setRespondida(false);
    if (indice + 1 < perguntas.length) setIndice(indice + 1);
    else setModo("relatorio");
  };

  const calcularRelatorio = (): RelatorioQuiz => {
    const total = respostas.length;
    const acertos = respostas.filter((r) => r.correta).length;
    const erros = total - acertos;

    const agrupar = (campo: "disciplina" | "materia") => {
      const map: Record<string, { acertos: number; erros: number; total: number }> = {};
      respostas.forEach((r) => {
        const k = (r[campo] as string) || "Sem categoria";
        if (!map[k]) map[k] = { acertos: 0, erros: 0, total: 0 };
        map[k].total++;
        if (r.correta) map[k].acertos++;
        else map[k].erros++;
      });
      // piores primeiro
      return Object.fromEntries(
        Object.entries(map).sort(
          (a, b) => a[1].acertos / a[1].total - b[1].acertos / b[1].total
        )
      );
    };

    return {
      total,
      acertos,
      erros,
      percentualAcerto: total ? (acertos / total) * 100 : 0,
      porNatureza: agrupar("disciplina"),
      porMateria: agrupar("materia"),
    };
  };

  const baixarRelatorio = async () => {
  const rel = calcularRelatorio();

  const itensDisciplina = Object.entries(rel.porNatureza).map(([nome, d]) => ({
  nome,
  ...d,
  taxa: d.total ? d.acertos / d.total : 0,
  pesoErro: d.total ? d.erros / d.total : 0,
}));
const itensMateria = Object.entries(rel.porMateria ?? {}).map(([nome, d]) => ({
  nome,
  ...d,
  taxa: d.total ? d.acertos / d.total : 0,
  pesoErro: d.total ? d.erros / d.total : 0,
}));

const sugestoes = [...itensMateria]
  .filter((i) => i.total > 0)
  .sort((a, b) => a.taxa - b.taxa)
  .map((i) => ({
    ...i,
    prioridade: Math.round(i.pesoErro * 100),
    sugestao:
      i.taxa >= 0.8
        ? "Manter revisão leve"
        : i.taxa >= 0.5
        ? "Revisar tópicos errados"
        : "Estudar teoria + refazer questões",
  }));

  // Por peso: ordena por pesoErro desc (errar mais = peso maior)
const porPeso = [...itensMateria]
  .filter((i) => i.total > 0)
  .sort((a, b) => b.pesoErro - a.pesoErro);

// Distribuição de notas (0-1) por matéria/disciplina/geral
const classificar = (taxa: number) =>
  taxa >= 0.8 ? "excelente" : taxa >= 0.5 ? "atencao" : "critico";

const barra = (taxa: number, label?: string) => {
  const pct = Math.round(taxa * 100);
  return `
    <div class="bar-row">
      <div class="bar-track">
        <div class="bar-fill" style="width:${pct}%;background:${corTaxa(taxa)}"></div>
      </div>
      <div class="bar-label" style="color:${corTaxa(taxa)}">${label ?? pct + "%"}</div>
    </div>`;
};

const distribuicao = (itens: typeof itensMateria) => {
  const exc = itens.filter((i) => i.taxa >= 0.8).length;
  const atn = itens.filter((i) => i.taxa >= 0.5 && i.taxa < 0.8).length;
  const cri = itens.filter((i) => i.taxa < 0.5).length;
  const total = itens.length || 1;
  return { exc, atn, cri, total };
};

const distGeral = {
  taxa: rel.total ? rel.acertos / rel.total : 0,
};

const distDisc = distribuicao(itensDisciplina);
const distMat = distribuicao(itensMateria);

  const linhaDisciplina = (nat: string, d: { acertos: number; erros: number; total: number }) => {
    const pct = d.total ? Math.round((d.acertos / d.total) * 100) : 0;
    const cor = pct < 50 ? "#c0392b" : pct < 75 ? "#d68910" : "#1f9d55";
    return `
      <tr>
        <td>${nat}</td>
        <td style="text-align:center">${d.acertos}</td>
        <td style="text-align:center">${d.erros}</td>
        <td style="text-align:center">${d.total}</td>
        <td style="text-align:center;color:${cor};font-weight:bold">${pct}%</td>
      </tr>`;
  };

  const html = `
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; }
      body { font-family: -apple-system, Roboto, sans-serif; padding: 28px; color: #111; }
      h1 { font-size: 22px; margin: 0 0 2px 0; }
      .sub { color: #666; font-size: 12px; margin-bottom: 20px; }
      h2 { font-size: 15px; margin: 26px 0 10px 0; padding-bottom: 4px; border-bottom: 2px solid #eee; }
      .resumo { display: flex; gap: 10px; margin-bottom: 8px; }
      .card { flex: 1; border: 1px solid #eee; border-radius: 10px; padding: 12px; text-align: center; }
      .card .num { font-size: 22px; font-weight: bold; }
      .card .lbl { font-size: 10px; color: #666; text-transform: uppercase; letter-spacing: .5px; }
      .grid2 { display: flex; gap: 20px; }
      .col { flex: 1; }
      .bar-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
      .bar-track { flex: 1; height: 14px; background: #f0f0f3; border-radius: 7px; overflow: hidden; }
      .bar-fill { height: 100%; border-radius: 7px; }
      .bar-label { width: 42px; text-align: right; font-size: 11px; font-weight: bold; }
      .bar-name { font-size: 11px; width: 150px; color: #333; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 4px; }
      th, td { padding: 7px 6px; border-bottom: 1px solid #eee; text-align: left; }
      th { background: #f5f5f5; font-size: 10px; text-transform: uppercase; color: #555; }
      td.c, th.c { text-align: center; }
      .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: bold; color: #fff; }
      .dist-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
      .dist-stack { flex: 1; height: 18px; border-radius: 9px; overflow: hidden; display: flex; background: #f0f0f3; }
      .dist-seg { height: 100%; }
      .dist-legend { font-size: 10px; color: #666; margin-top: 6px; }
      .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; }
      .nota-geral { font-size: 28px; font-weight: bold; }
      .footer { margin-top: 28px; font-size: 10px; color: #999; text-align: center; }
    </style>
  </head>
  <body>
    <h1>Relatório de Desempenho</h1>
    <div class="sub">Gerado em ${new Date().toLocaleString("pt-BR")} - Flash Concurseiro · Relatório gerado automaticamente</div>
    <div class="sub">${concursoId} - ${cargoSelecionado}</div>
    <div class="resumo">
      <div class="card"><div class="num">${rel.total}</div><div class="lbl">Total</div></div>
      <div class="card"><div class="num" style="color:#1f9d55">${rel.acertos}</div><div class="lbl">Acertos</div></div>
      <div class="card"><div class="num" style="color:#c0392b">${rel.erros}</div><div class="lbl">Erros</div></div>
      <div class="card"><div class="num" style="color:${corTaxa(distGeral.taxa)}">${distGeral.taxa.toFixed(2)}</div><div class="lbl">Nota geral (0–1)</div></div>
    </div>

    <h2>Gráfico por disciplina (taxa de acerto)</h2>
    ${itensDisciplina.length
      ? itensDisciplina.map((i) => `
          <div class="bar-row">
            <div class="bar-name">${i.nome}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round(i.taxa * 100)}%;background:${corTaxa(i.taxa)}"></div></div>
            <div class="bar-label" style="color:${corTaxa(i.taxa)}">${i.taxa.toFixed(2)}</div>
          </div>`).join("")
      : `<div class="dist-legend">Sem dados.</div>`}

    <h2>Gráfico por matéria (taxa de acerto)</h2>
    ${itensMateria.length
      ? itensMateria.map((i) => `
          <div class="bar-row">
            <div class="bar-name">${i.nome}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round(i.taxa * 100)}%;background:${corTaxa(i.taxa)}"></div></div>
            <div class="bar-label" style="color:${corTaxa(i.taxa)}">${i.taxa.toFixed(2)}</div>
          </div>`).join("")
      : `<div class="dist-legend">Sem dados.</div>`}

    <h2>Sugestão de estudo (foco recomendado)</h2>
    <table>
      <thead>
        <tr><th>Matéria</th><th class="c">Acertos</th><th class="c">Erros</th><th class="c">Nota</th><th class="c">Prioridade</th><th>Sugestão</th></tr>
      </thead>
      <tbody>
        ${sugestoes.length
          ? sugestoes.map((s) => `
              <tr>
                <td>${s.nome}</td>
                <td class="c">${s.acertos}</td>
                <td class="c">${s.erros}</td>
                <td class="c" style="font-weight:bold;color:${corTaxa(s.taxa)}">${s.taxa.toFixed(2)}</td>
                <td class="c">${s.prioridade}</td>
                <td>${s.sugestao}</td>
              </tr>`).join("")
          : `<tr><td colspan="6" class="c" style="color:#999">Sem dados</td></tr>`}
      </tbody>
    </table>

    <h2>Estudo por peso (errar mais = peso maior)</h2>
    <table>
      <thead>
        <tr><th>Matéria</th><th class="c">Erros</th><th class="c">Total</th><th class="c">Peso do erro</th><th class="c">Nota</th></tr>
      </thead>
      <tbody>
        ${porPeso.length
          ? porPeso.map((p) => `
              <tr>
                <td>${p.nome}</td>
                <td class="c" style="color:#c0392b;font-weight:bold">${p.erros}</td>
                <td class="c">${p.total}</td>
                <td class="c">${Math.round(p.pesoErro * 100)}</td>
                <td class="c" style="font-weight:bold;color:${corTaxa(p.taxa)}">${p.taxa.toFixed(2)}</td>
              </tr>`).join("")
          : `<tr><td colspan="5" class="c" style="color:#999">Sem dados</td></tr>`}
      </tbody>
    </table>

    <h2>Distribuição de notas (0 = pior · 1 = excelente · corte 0.8)</h2>

${/* Linha 1: Nota geral — mesmo padrão de barra + valor */ ""}
<div class="bar-row">
  <div class="bar-name" style="font-weight:bold">Geral</div>
  <div class="bar-track">
    <div class="bar-fill" style="width:${Math.round(distGeral.taxa * 100)}%;background:${corTaxa(distGeral.taxa)}"></div>
  </div>
  <div class="bar-label" style="color:${corTaxa(distGeral.taxa)}">${distGeral.taxa.toFixed(2)}</div>
</div>

${/* Linha 2: distribuição por disciplina — barra empilhada no MESMO track, com legenda de contagem */ ""}
<div class="bar-row">
  <div class="bar-name">Disciplinas</div>
  <div class="bar-track" style="display:flex;overflow:hidden">
    <div class="bar-fill" style="width:${(distDisc.exc / distDisc.total) * 100}%;background:#1f9d55;border-radius:0"></div>
    <div class="bar-fill" style="width:${(distDisc.atn / distDisc.total) * 100}%;background:#d68910;border-radius:0"></div>
    <div class="bar-fill" style="width:${(distDisc.cri / distDisc.total) * 100}%;background:#c0392b;border-radius:0"></div>
  </div>
  <div class="bar-label" style="color:#666;font-weight:normal;width:auto">
    ${distDisc.exc}/${distDisc.atn}/${distDisc.cri}
  </div>
</div>

${/* Linha 3: distribuição por matéria — mesmo padrão */ ""}
<div class="bar-row">
  <div class="bar-name">Matérias</div>
  <div class="bar-track" style="display:flex;overflow:hidden">
    <div class="bar-fill" style="width:${(distMat.exc / distMat.total) * 100}%;background:#1f9d55;border-radius:0"></div>
    <div class="bar-fill" style="width:${(distMat.atn / distMat.total) * 100}%;background:#d68910;border-radius:0"></div>
    <div class="bar-fill" style="width:${(distMat.cri / distMat.total) * 100}%;background:#c0392b;border-radius:0"></div>
  </div>
  <div class="bar-label" style="color:#666;font-weight:normal;width:auto">
    ${distMat.exc}/${distMat.atn}/${distMat.cri}
  </div>
</div>

<div class="dist-legend" style="margin-top:10px">
  <span class="dot" style="background:#1f9d55"></span> Excelente (≥ 0.8) &nbsp;
  <span class="dot" style="background:#d68910"></span> Atenção (0.5–0.8) &nbsp;
  <span class="dot" style="background:#c0392b"></span> Crítico (&lt; 0.5) &nbsp;
  <span style="color:#999">· contagem E/A/C à direita</span>
</div>

    
  </body>
</html>`;

  const { base64 } = await Print.printToFileAsync({
    html,
    base64: true,
  });

  if (!base64) {
    Alert.alert("Erro", "Não foi possível gerar o PDF.");
    return;
  }

  // 2. Gravar em Paths.cache com nome legível
  const nomeArquivo = `relatorio-flash-concurseiro-${new Date().toISOString().slice(0, 10)}.pdf`;
  const arquivo = new File(Paths.cache, nomeArquivo);
  arquivo.create({ overwrite: true });
  arquivo.write(base64, { encoding: "base64" });

  // 3. Compartilhar o novo arquivo
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(arquivo.uri, {
      mimeType: "application/pdf",
      dialogTitle: "Compartilhar relatório",
      UTI: "com.adobe.pdf",
    });
  } else {
    Alert.alert("PDF gerado", `Arquivo salvo em: ${arquivo.uri}`);
  }
};

  // ---------- MENU ----------
    if (modo === "menu") {
    return (
      <ScrollView
        style={{ backgroundColor: palette.background }}
        contentContainerStyle={styles.container}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
          <Text style={{ color: palette.textSecondary }}>← Voltar</Text>
        </TouchableOpacity>

        <Text style={[styles.title, { color: palette.text }]}>Escolha o Cargo</Text>

        {cargos.map((c) => (
          <TouchableOpacity
            key={c}
            onPress={() => setCargoSelecionado(c)}
            style={[
              styles.btn,
              { borderColor: palette.backgroundSelected },
              cargoSelecionado === c && {
                backgroundColor: palette.backgroundSelected,
                borderColor: palette.text,
              },
            ]}
          >
            <Text style={{ color: palette.text }}>{c}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
  disabled={!cargoSelecionado}
  style={[styles.startBtn, { opacity: cargoSelecionado ? 1 : 0.5, backgroundColor: "#1f9d55" }]}
  onPress={() =>
   {
    console.log("params: ", {
      concursoId: concursoId!,
      cargo: cargoSelecionado || "",
      nivel: nivelSelecionado || "",
    } )

     router.push({
      pathname: "/estudos",
      params: {
        concursoId: concursoId!,
        cargo: cargoSelecionado || "",
        nivel: nivelSelecionado || "",
      },
    })
   }
  }
>
  <Text style={styles.startBtnText}>📚 Estudos Avulsos</Text>
</TouchableOpacity>

        <TouchableOpacity
          disabled={!cargoSelecionado}
          style={[
            styles.startBtn,
            { backgroundColor: palette.primary, opacity: cargoSelecionado ? 1 : 0.5 },
          ]}
          onPress={() => iniciar("quiz")}
        >
          <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
            Iniciar Quiz
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={!cargoSelecionado}
          style={[
            styles.startBtn,
            { backgroundColor: palette.primary, opacity: cargoSelecionado ? 1 : 0.5 },
          ]}
          onPress={() => iniciar("flashcard")}
        >
          <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
            Iniciar Flashcards
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ---------- QUIZ ----------
  // if (modo === "quiz" && perguntas[indice]) {
  //   const p = perguntas[indice];
  //   return (
  //     <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
  //       <Text style={[styles.progresso, { color: palette.textSecondary }]}>
  //         {indice + 1} / {perguntas.length} · {p.disciplina} › {p.materia}
  //       </Text>
  //       <Text style={[styles.enunciado, { color: palette.text }]}>{p.enunciado}</Text>

  //       {Object.entries(p.alternativas).map(([letra, texto]) => {
  //         const isSel = selecionada === letra;
  //         const isCorreta = letra === p.respostaCorreta;
  //         let bg = palette.backgroundElement;
  //         if (respondida && isCorreta) bg = "#F0F0F3";
  //         else if (respondida && isSel && !isCorreta) bg = "#1e1e1e";
  //         const txtColor = respondida && (isSel || isCorreta) ? "#fff" : palette.text;

  //         return (
  //           <TouchableOpacity
  //             key={letra}
  //             disabled={respondida}
  //             onPress={() => responderQuiz(p, letra)}
  //             style={[styles.altBtn, { backgroundColor: bg, borderColor: palette.backgroundSelected }]}
  //           >
  //             <Text style={{ color: txtColor }}>
  //               <Text style={{ fontWeight: "bold" }}>{letra})</Text> {texto}
  //             </Text>
  //           </TouchableOpacity>
  //         );
  //       })}

  //       {respondida && (
  //         <View style={[styles.feedback, { backgroundColor: palette.backgroundElement }]}>
  //           <Text
  //             style={{
  //               color: selecionada === p.respostaCorreta ? "#1f9d55" : "#c0392b",
  //               fontWeight: "bold",
  //               marginBottom: Spacing.one,
  //             }}
  //           >
  //             {selecionada === p.respostaCorreta
  //               ? "✅ Acertou!"
  //               : `❌ Correta: ${p.respostaCorreta}`}
  //           </Text>
  //           {p.explicacao ? (
  //             <Text style={{ color: palette.textSecondary }}>{p.explicacao}</Text>
  //           ) : null}
  //         </View>
  //       )}

  //       <TouchableOpacity
  //         disabled={!respondida}
  //         onPress={proxima}
  //         style={[styles.startBtn, { opacity: respondida ? 1 : 0.5 }]}
  //       >
  //         <Text style={styles.startBtnText}>
  //           {indice + 1 < perguntas.length ? "Próxima" : "Ver relatório"}
  //         </Text>
  //       </TouchableOpacity>

  //       <TouchableOpacity onPress={() => setModo("relatorio")} style={styles.finishBtn}>
  //         <Text style={{ color: palette.textSecondary }}>Finalizar agora</Text>
  //       </TouchableOpacity>
  //     </ScrollView>
  //   );
  // }
    if (modo === "quiz" && perguntas[indice]) {
    const p = perguntas[indice];
    return (
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <Text style={[styles.progresso, { color: palette.textSecondary }]}>
          {indice + 1} / {perguntas.length} · {p.disciplina} › {p.materia}
        </Text>
        <Text style={[styles.enunciado, { color: palette.text }]}>{p.enunciado}</Text>

        {Object.entries(p.alternativas).map(([letra, texto]) => {
          const isSel = selecionada === letra;
          const isCorreta = letra === p.respostaCorreta;

          let bg: string = palette.backgroundElement;
          let fg: string = palette.text;
          if (respondida) {
            if (isCorreta) { bg = palette.success; fg = palette.onPrimary; }
            else if (isSel) { bg = palette.error; fg = palette.onPrimary; }
          }

          return (
            <TouchableOpacity
              key={letra}
              disabled={respondida}
              onPress={() => responderQuiz(p, letra)}
              style={[styles.altBtn, { backgroundColor: bg, borderColor: palette.backgroundSelected }]}
            >
              <Text style={{ color: fg }}>
                <Text style={{ fontWeight: "bold" }}>{letra})</Text> {texto}
              </Text>
            </TouchableOpacity>
          );
        })}

        {respondida && (
          <View style={[styles.feedback, { backgroundColor: palette.backgroundElement }]}>
            <Text
              style={{
                color: selecionada === p.respostaCorreta ? palette.success : palette.error,
                fontWeight: "bold",
                marginBottom: Spacing.one,
              }}
            >
              {selecionada === p.respostaCorreta
                ? "✅ Acertou!"
                : `❌ Correta: ${p.respostaCorreta}`}
            </Text>
            {p.explicacao ? (
              <Text style={{ color: palette.textSecondary }}>{p.explicacao}</Text>
            ) : null}
          </View>
        )}

        <TouchableOpacity
          disabled={!respondida}
          onPress={proxima}
          style={[
            styles.startBtn,
            { backgroundColor: palette.primary, opacity: respondida ? 1 : 0.5 },
          ]}
        >
          <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
            {indice + 1 < perguntas.length ? "Próxima" : "Ver relatório"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setModo("relatorio")} style={styles.finishBtn}>
          <Text style={{ color: palette.textSecondary }}>Finalizar agora</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ---------- FLASHCARD ----------
  // if (modo === "flashcard" && perguntas[indice]) {
  //   const p = perguntas[indice];
  //   return (
  //     <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
  //       <Text style={[styles.progresso, { color: palette.textSecondary }]}>
  //         Flashcard {indice + 1} / {perguntas.length}
  //       </Text>
  //       <Text style={[styles.enunciado, { color: palette.text }]}>{p.enunciado}</Text>

  //       {mostrarRespostaFlash ? (
  //         <Text style={[styles.resposta, { color: "#1f9d55" }]}>
  //           Resposta: {p.respostaCorreta}) {p.alternativas[p.respostaCorreta]}
  //         </Text>
  //       ) : (
  //         <TouchableOpacity
  //           onPress={() => setMostrarRespostaFlash(true)}
  //           style={[styles.altBtn, { backgroundColor: palette.backgroundElement, borderColor: palette.backgroundSelected }]}
  //         >
  //           <Text style={{ color: palette.text }}>Mostrar Resposta</Text>
  //         </TouchableOpacity>
  //       )}

  //       <TouchableOpacity
  //         disabled={!mostrarRespostaFlash}
  //         onPress={() => {
  //           setMostrarRespostaFlash(false);
  //           if (indice + 1 < perguntas.length) setIndice(indice + 1);
  //           else setModo("menu");
  //         }}
  //         style={[styles.startBtn, { opacity: mostrarRespostaFlash ? 1 : 0.5 }]}
  //       >
  //         <Text style={styles.startBtnText}>Próximo</Text>
  //       </TouchableOpacity>
  //     </ScrollView>
  //   );
  // }
    if (modo === "flashcard" && perguntas[indice]) {
    const p = perguntas[indice];
    return (
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <Text style={[styles.progresso, { color: palette.textSecondary }]}>
          Flashcard {indice + 1} / {perguntas.length}
        </Text>
        <Text style={[styles.enunciado, { color: palette.text }]}>{p.enunciado}</Text>

        {mostrarRespostaFlash ? (
          <Text style={[styles.resposta, { color: palette.success }]}>
            Resposta: {p.respostaCorreta}) {p.alternativas[p.respostaCorreta]}
          </Text>
        ) : (
          <TouchableOpacity
            onPress={() => setMostrarRespostaFlash(true)}
            style={[
              styles.altBtn,
              { backgroundColor: palette.backgroundElement, borderColor: palette.backgroundSelected },
            ]}
          >
            <Text style={{ color: palette.text }}>Mostrar Resposta</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          disabled={!mostrarRespostaFlash}
          onPress={() => {
            setMostrarRespostaFlash(false);
            if (indice + 1 < perguntas.length) setIndice(indice + 1);
            else setModo("menu");
          }}
          style={[
            styles.startBtn,
            { backgroundColor: palette.primary, opacity: mostrarRespostaFlash ? 1 : 0.5 },
          ]}
        >
          <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>Próximo</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ---------- RELATÓRIO ----------
  // if (modo === "relatorio") {
  //   const rel = calcularRelatorio();
  //   return (
  //     <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
  //       <Text style={[styles.title, { color: palette.text }]}>Relatório</Text>
  //       <Text style={{ color: palette.text }}>
  //         Total: {rel.total} · Acertos: {rel.acertos} · Erros: {rel.erros} ·{" "}
  //         {rel.percentualAcerto.toFixed(1)}%
  //       </Text>

  //       <Text style={[styles.subtitle, { color: palette.text }]}>Por disciplina</Text>
  //       {Object.entries(rel.porNatureza).length === 0 && (
  //         <Text style={{ color: palette.textSecondary }}>Sem dados.</Text>
  //       )}
  //       {Object.entries(rel.porNatureza).map(([nat, d]) => {
  //         const pct = d.total ? Math.round((d.acertos / d.total) * 100) : 0;
  //         const cor = pct < 50 ? "#c0392b" : pct < 75 ? "#d68910" : "#1f9d55";
  //         return (
  //           <View key={nat} style={[styles.statRow, { backgroundColor: palette.backgroundElement }]}>
  //             <Text style={{ color: palette.text, flex: 1 }}>{nat}</Text>
  //             <Text style={{ color: cor, fontWeight: "bold" }}>{pct}%</Text>
  //           </View>
  //         );
  //       })}

  //       <Text style={[styles.subtitle, { color: palette.text }]}>Por matéria</Text>
  //       {Object.entries(rel.porMateria ?? {}).map(([m, d]) => {
  //         const pct = d.total ? Math.round((d.acertos / d.total) * 100) : 0;
  //         const cor = pct < 50 ? "#c0392b" : pct < 75 ? "#d68910" : "#1f9d55";
  //         return (
  //           <View key={m} style={[styles.statRow, { backgroundColor: palette.backgroundElement }]}>
  //             <Text style={{ color: palette.text, flex: 1 }}>{m}</Text>
  //             <Text style={{ color: cor, fontWeight: "bold" }}>{pct}%</Text>
  //           </View>
  //         );
  //       })}

  //       <TouchableOpacity style={styles.startBtn} onPress={baixarRelatorio}>
  //         <Text style={styles.startBtnText}>📄 Baixar Relatório (PDF)</Text>
  //       </TouchableOpacity>
  //       <TouchableOpacity style={styles.finishBtn} onPress={() => setModo("menu")}>
  //         <Text style={{ color: palette.textSecondary }}>Voltar ao menu</Text>
  //       </TouchableOpacity>
  //     </ScrollView>
  //   );
  // }
  if (modo === "relatorio") {
    const rel = calcularRelatorio();
    return (
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: palette.text }]}>Relatório</Text>
        <Text style={{ color: palette.text }}>
          Total: {rel.total} · Acertos: {rel.acertos} · Erros: {rel.erros} ·{" "}
          {rel.percentualAcerto.toFixed(1)}%
        </Text>

        {(["porNatureza", "porMateria"] as const).map((chave) => (
          <View key={chave}>
            <Text style={[styles.subtitle, { color: palette.text }]}>
              {chave === "porNatureza" ? "Por disciplina" : "Por matéria"}
            </Text>
            {Object.entries((rel[chave] as Record<string, any>) ?? {}).length === 0 && (
              <Text style={{ color: palette.textSecondary }}>Sem dados.</Text>
            )}
            {Object.entries((rel[chave] as Record<string, any>) ?? {}).map(([nome, d]) => {
              const pct = d.total ? Math.round((d.acertos / d.total) * 100) : 0;
              return (
                <View
                  key={nome}
                  style={[styles.statRow, { backgroundColor: palette.backgroundElement }]}
                >
                  <Text style={{ color: palette.text, flex: 1 }}>{nome}</Text>
                  <Text style={{ color: corTaxa(pct / 100), fontWeight: "bold" }}>{pct}%</Text>
                </View>
              );
            })}
          </View>
        ))}

        <TouchableOpacity
          style={[styles.startBtn, { backgroundColor: palette.primary }]}
          onPress={baixarRelatorio}
        >
          <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
            📄 Baixar Relatório (PDF)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.finishBtn} onPress={() => setModo("menu")}>
          <Text style={{ color: palette.textSecondary }}>Voltar ao menu</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, paddingBottom: Spacing.six },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  backLink: { marginBottom: Spacing.two },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: Spacing.three, fontFamily: Fonts?.sans },
  subtitle: { fontSize: 16, fontWeight: "bold", marginTop: Spacing.four, marginBottom: Spacing.two },
  enunciado: { fontSize: 18, marginVertical: Spacing.three, fontFamily: Fonts?.sans },
  progresso: { fontSize: 13, fontFamily: Fonts?.sans },
  altBtn: { padding: Spacing.three, borderWidth: 1, borderRadius: 10, marginBottom: Spacing.two },
  btn: { padding: Spacing.three, borderWidth: 1, borderRadius: 10, marginBottom: Spacing.two },
  // ↓ sem backgroundColor/color aqui — vem do palette via style inline
  startBtn: { padding: Spacing.three, borderRadius: 10, alignItems: "center", marginTop: Spacing.three },
  startBtnText: { fontWeight: "bold" },
  finishBtn: { padding: Spacing.two, borderRadius: 8, alignItems: "center", marginTop: Spacing.two },
  resposta: { fontSize: 16, marginVertical: Spacing.three, fontWeight: "bold" },
  feedback: { padding: Spacing.three, borderRadius: 10, marginBottom: Spacing.two },
  statRow: { flexDirection: "row", padding: Spacing.three, borderRadius: 10, marginBottom: Spacing.two, alignItems: "center" },
});