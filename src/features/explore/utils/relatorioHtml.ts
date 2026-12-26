import type { RelatorioQuiz } from "@/types";
import { corTaxa } from "./relatorio";

type RelatorioItem = {
  nome: string;
  acertos: number;
  erros: number;
  total: number;
  taxa: number;
  pesoErro: number;
};

type RelatorioHtmlContext = {
  concursoId?: string;
  cargoSelecionado: string;
};

const paraItens = (grupo: RelatorioQuiz["porMateria"]): RelatorioItem[] =>
  Object.entries(grupo).map(([nome, dados]) => ({
    nome,
    ...dados,
    taxa: dados.total ? dados.acertos / dados.total : 0,
    pesoErro: dados.total ? dados.erros / dados.total : 0,
  }));

const distribuicao = (itens: RelatorioItem[]) => {
  const exc = itens.filter((i) => i.taxa >= 0.8).length;
  const atn = itens.filter((i) => i.taxa >= 0.5 && i.taxa < 0.8).length;
  const cri = itens.filter((i) => i.taxa < 0.5).length;
  const total = itens.length || 1;
  return { exc, atn, cri, total };
};

export const buildReportHtml = (
  relatorio: RelatorioQuiz,
  contexto: RelatorioHtmlContext
): string => {
  const itensDisciplina = paraItens(relatorio.porNatureza);
  const itensMateria = paraItens(relatorio.porMateria ?? {});

  const sugestoes = [...itensMateria]
    .filter((item) => item.total > 0)
    .sort((a, b) => a.taxa - b.taxa)
    .map((item) => ({
      ...item,
      prioridade: Math.round(item.pesoErro * 100),
      sugestao:
        item.taxa >= 0.8
          ? "Manter revisão leve"
          : item.taxa >= 0.5
            ? "Revisar tópicos errados"
            : "Estudar teoria + refazer questões",
    }));

  const porPeso = [...itensMateria]
    .filter((item) => item.total > 0)
    .sort((a, b) => b.pesoErro - a.pesoErro);

  const distGeral = {
    taxa: relatorio.total ? relatorio.acertos / relatorio.total : 0,
  };
  const distDisc = distribuicao(itensDisciplina);
  const distMat = distribuicao(itensMateria);

  return `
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
    <div class="sub">${contexto.concursoId} - ${contexto.cargoSelecionado}</div>
    <div class="resumo">
      <div class="card"><div class="num">${relatorio.total}</div><div class="lbl">Total</div></div>
      <div class="card"><div class="num" style="color:#1f9d55">${relatorio.acertos}</div><div class="lbl">Acertos</div></div>
      <div class="card"><div class="num" style="color:#c0392b">${relatorio.erros}</div><div class="lbl">Erros</div></div>
      <div class="card"><div class="num" style="color:${corTaxa(distGeral.taxa)}">${distGeral.taxa.toFixed(2)}</div><div class="lbl">Nota geral (0–1)</div></div>
    </div>

    <h2>Gráfico por disciplina (taxa de acerto)</h2>
    ${itensDisciplina.length
      ? itensDisciplina.map((item) => `
          <div class="bar-row">
            <div class="bar-name">${item.nome}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round(item.taxa * 100)}%;background:${corTaxa(item.taxa)}"></div></div>
            <div class="bar-label" style="color:${corTaxa(item.taxa)}">${item.taxa.toFixed(2)}</div>
          </div>`).join("")
      : `<div class="dist-legend">Sem dados.</div>`}

    <h2>Gráfico por matéria (taxa de acerto)</h2>
    ${itensMateria.length
      ? itensMateria.map((item) => `
          <div class="bar-row">
            <div class="bar-name">${item.nome}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round(item.taxa * 100)}%;background:${corTaxa(item.taxa)}"></div></div>
            <div class="bar-label" style="color:${corTaxa(item.taxa)}">${item.taxa.toFixed(2)}</div>
          </div>`).join("")
      : `<div class="dist-legend">Sem dados.</div>`}

    <h2>Sugestão de estudo (foco recomendado)</h2>
    <table>
      <thead>
        <tr><th>Matéria</th><th class="c">Acertos</th><th class="c">Erros</th><th class="c">Nota</th><th class="c">Prioridade</th><th>Sugestão</th></tr>
      </thead>
      <tbody>
        ${sugestoes.length
          ? sugestoes.map((sugestao) => `
              <tr>
                <td>${sugestao.nome}</td>
                <td class="c">${sugestao.acertos}</td>
                <td class="c">${sugestao.erros}</td>
                <td class="c" style="font-weight:bold;color:${corTaxa(sugestao.taxa)}">${sugestao.taxa.toFixed(2)}</td>
                <td class="c">${sugestao.prioridade}</td>
                <td>${sugestao.sugestao}</td>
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
          ? porPeso.map((item) => `
              <tr>
                <td>${item.nome}</td>
                <td class="c" style="color:#c0392b;font-weight:bold">${item.erros}</td>
                <td class="c">${item.total}</td>
                <td class="c">${Math.round(item.pesoErro * 100)}</td>
                <td class="c" style="font-weight:bold;color:${corTaxa(item.taxa)}">${item.taxa.toFixed(2)}</td>
              </tr>`).join("")
          : `<tr><td colspan="5" class="c" style="color:#999">Sem dados</td></tr>`}
      </tbody>
    </table>

    <h2>Distribuição de notas (0 = pior · 1 = excelente · corte 0.8)</h2>

    <div class="bar-row">
      <div class="bar-name" style="font-weight:bold">Geral</div>
      <div class="bar-track">
        <div class="bar-fill" style="width:${Math.round(distGeral.taxa * 100)}%;background:${corTaxa(distGeral.taxa)}"></div>
      </div>
      <div class="bar-label" style="color:${corTaxa(distGeral.taxa)}">${distGeral.taxa.toFixed(2)}</div>
    </div>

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
};
