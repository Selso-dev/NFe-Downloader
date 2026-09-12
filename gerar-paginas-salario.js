#!/usr/bin/env node
/* =========================================================
   Gerador de páginas de valores pré-calculados (SEO programático)
   ---------------------------------------------------------
   Cria uma página estática para cada salário da lista abaixo, usando
   o MESMO calc-engine.js do site — assim os números nunca divergem
   das calculadoras. Rode sempre que atualizar as tabelas do ano:

       node gerar-paginas-salario.js

   Atenção: não aumente muito a lista. 25–40 páginas com contexto
   próprio funcionam; 300 páginas quase idênticas viram conteúdo raso
   e o Google penaliza o site inteiro.
   ========================================================= */
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const BASE = 'https://www.suacalculadoraclt.com.br';
const HOJE = '2026-09-11';
const HOJE_EXT = '11 de setembro de 2026';

// `const` dentro de eval fica preso ao escopo do eval — por isso exportamos
// explicitamente para globalThis antes de ler.
eval(fs.readFileSync(path.join(DIR, 'assets', 'calc-engine.js'), 'utf8')
     + '\nglobalThis.__CE = CalcEngine;');
const CE = globalThis.__CE;

const MIN = CE.SALARIO_MINIMO_2026;
const brl = v => CE.brl(v);
const slugNum = v => String(v).replace(/\./g, '').replace(/,/g, '');

/* Valores escolhidos por volume de busca real: múltiplos redondos,
   o salário mínimo, e os pontos de virada da legislação de 2026. */
const VALORES = [
  1621, 1800, 2000, 2200, 2500, 2800, 3000, 3300, 3500, 3800,
  4000, 4500, 5000, 5500, 6000, 6500, 7000, 7500, 8000, 8500,
  9000, 10000, 12000, 15000, 20000,
];

const fmtInt = v => v.toLocaleString('pt-BR');

/* ---------- Texto de contexto, específico por faixa ---------- */
function contexto(v, r) {
  const minimos = (v / MIN).toFixed(1).replace('.', ',');
  const efetivaInss = ((r.inss / v) * 100).toFixed(2).replace('.', ',');
  const efetivaTotal = (((v - r.liquido) / v) * 100).toFixed(2).replace('.', ',');
  const p = [];

  p.push(`Um salário bruto de ${brl(v)} equivale a ${minimos} salários mínimos em 2026 ` +
    `(o mínimo é de ${brl(MIN)}). O desconto do INSS fica em ${brl(r.inss)}, ` +
    `uma alíquota efetiva de ${efetivaInss}% — sempre menor que a alíquota nominal da última ` +
    `faixa atingida, porque a contribuição é progressiva e cada percentual incide só sobre ` +
    `a parte do salário dentro da sua faixa.`);

  if (r.irrf === 0 && r.irrfBruto === 0) {
    p.push(`Neste valor não há Imposto de Renda a pagar, e nem seria preciso recorrer à nova lei: ` +
      `a base de cálculo de ${brl(r.baseCalculoIR)} já fica abaixo da faixa de isenção da tabela ` +
      `tradicional, que é de R$ 2.428,80. O único desconto obrigatório é o INSS.`);
  } else if (r.irrf === 0) {
    p.push(`Aqui está o efeito prático da Lei nº 15.270/2025. Pela tabela tradicional, este salário ` +
      `pagaria ${brl(r.irrfBruto)} de Imposto de Renda. O redutor criado pela lei cobre ` +
      `integralmente esse valor e o imposto cai a zero. A isenção alcança salários brutos de até ` +
      `R$ 5.583,18 — ponto em que o rendimento tributável (o bruto menos o INSS) chega aos ` +
      `R$ 5.000 que a lei fixou. Uma calculadora desatualizada, que ainda não aplica a lei, ` +
      `mostraria um líquido ${brl(r.irrfBruto)} menor do que o real.`);
  } else if (r.reducaoLei > 0) {
    p.push(`Este salário está na faixa de transição da Lei nº 15.270/2025: o redutor existe, mas já ` +
      `não zera o imposto. Pela tabela o IR seria de ${brl(r.irrfBruto)}; o redutor abate ` +
      `${brl(r.reducaoLei)} e sobram ${brl(r.irrf)} a recolher. O redutor diminui de forma contínua ` +
      `até acabar em R$ 7.350 de rendimento tributável — cada real a mais de salário nessa faixa ` +
      `é tributado de forma mais pesada que o anterior.`);
  } else {
    p.push(`Acima de R$ 7.350 de rendimento tributável não há mais redutor da Lei nº 15.270/2025: ` +
      `o Imposto de Renda de ${brl(r.irrf)} é o valor cheio da tabela progressiva. Somando INSS e IR, ` +
      `a carga total sobre este salário é de ${efetivaTotal}%.`);
  }

  if (v > CE.INSS_TETO_2026) {
    p.push(`Como ${brl(v)} está acima do teto do salário de contribuição (${brl(CE.INSS_TETO_2026)}), ` +
      `o INSS trava em ${brl(CE.INSS_DESCONTO_MAXIMO_2026)} e não sobe mais, por maior que seja o salário. ` +
      `Na prática, a partir daí todo aumento é tributado apenas pelo Imposto de Renda.`);
  }

  return p.map(t => `      <p>${t}</p>`).join('\n');
}

function linhaDependentes(v) {
  // O motor já aplica a dedução mais benéfica automaticamente, como manda a lei.
  return [0, 1, 2, 3, 4].map(d => {
    const r = CE.calcularSalarioLiquido({ bruto: v, dependentes: d });
    const qual = r.tipoDeducao === 'simplificado'
      ? `Simplificado (${brl(r.deducaoSimplificada)})`
      : `Dependentes (${brl(r.deducaoPorDependentes)})`;
    return `          <tr><td>${d === 0 ? 'Sem dependentes' : d + (d > 1 ? ' dependentes' : ' dependente')}</td>` +
      `<td>${brl(r.inss)}</td><td>${brl(r.irrf)}</td><td><strong>${brl(r.liquido)}</strong></td>` +
      `<td>${qual}</td></tr>`;
  }).join('\n');
}

function vizinhos(v) {
  const i = VALORES.indexOf(v);
  const out = [];
  if (i > 0) out.push(VALORES[i - 1]);
  if (i < VALORES.length - 1) out.push(VALORES[i + 1]);
  if (i > 1) out.push(VALORES[i - 2]);
  if (i < VALORES.length - 2) out.push(VALORES[i + 2]);
  return out.slice(0, 4).sort((a, b) => a - b);
}

const NAV = `
<header class="site-header">
  <div class="header-inner">
    <a href="/" class="logo"><span class="stamp-mark">CLT</span>Calculadoras CLT</a>
    <button class="nav-toggle" aria-label="Abrir menu" aria-expanded="false">☰</button>
    <nav class="main-nav">
      <a href="/#salario-clt">Salário e CLT</a>
      <a href="/#inss-ir">INSS e IR</a>
      <a href="/#ferramentas">Ferramentas</a>
      <a href="/sobre">Sobre</a>
      <a href="/contato">Contato</a>
    </nav>
  </div>
</header>`;

const RODAPE = `
<footer class="site-footer">
  <div class="container footer-grid">
    <div><div class="logo" style="margin-bottom:10px;"><span class="stamp-mark">CLT</span>Calculadoras CLT</div>
      <p style="font-size:.85rem;">Ferramentas gratuitas para simular salário, rescisão, férias, 13º, FGTS, INSS e Imposto de Renda com as regras de 2026.</p></div>
    <div><h4>Salário e CLT</h4>
      <a href="/">Salário líquido</a>
      <a href="/calculadora-salario-bruto">Bruto a partir do líquido</a>
      <a href="/calculadora-rescisao-clt">Rescisão CLT</a>
      <a href="/calculadora-ferias">Férias</a>
      <a href="/calculadora-13-salario">13º salário</a>
      <a href="/calculadora-fgts">FGTS</a>
      <a href="/calculadora-hora-extra">Hora extra</a>
      <a href="/calculadora-aviso-previo">Aviso prévio</a>
      <a href="/calculadora-seguro-desemprego">Seguro-desemprego</a></div>
    <div><h4>INSS, IR e MEI</h4>
      <a href="/calculadora-inss">Calculadora INSS</a>
      <a href="/calculadora-inss-autonomo-mei">INSS autônomo / MEI</a>
      <a href="/calculadora-irrf">Calculadora IRRF</a>
      <a href="/tabela-inss-2026">Tabela INSS 2026</a>
      <a href="/tabela-irrf-2026">Tabela IRRF 2026</a></div>
    <div><h4>Ferramentas e institucional</h4>
      <a href="/calculadora-clt-x-pj">CLT x PJ</a>
      <a href="/calendario-clt-2026">Calendário CLT 2026</a>
      <a href="/como-calculamos">Como calculamos</a>
      <a href="/sobre">Sobre o site</a>
      <a href="/politica-de-privacidade">Política de privacidade</a>
      <a href="/contato">Contato</a></div>
  </div>
  <div class="container footer-bottom"><span>© <span data-year>2026</span> Calculadoras CLT. Conteúdo educacional, não substitui aconselhamento contábil ou jurídico.</span></div>
</footer>
<script src="assets/main.js"></script>`;

function pagina(v) {
  const r = CE.calcularSalarioLiquido({ bruto: v });
  const slug = `salario-liquido-de-${slugNum(v)}-reais`;
  const titulo = `Salário Líquido de R$ ${fmtInt(v)} em 2026 — Quanto Recebe na Conta`;
  const desc = `Quem ganha R$ ${fmtInt(v)} de salário bruto recebe ${brl(r.liquido)} líquidos em 2026. ` +
    `Veja o desconto de INSS (${brl(r.inss)}) e de IRRF (${brl(r.irrf)}) passo a passo.`;

  const faq = [
    {
      q: `Quanto é o líquido de R$ ${fmtInt(v)} em 2026?`,
      a: `Um salário bruto de ${brl(v)} resulta em ${brl(r.liquido)} líquidos por mês, ` +
         `considerando apenas os descontos obrigatórios: ${brl(r.inss)} de INSS e ${brl(r.irrf)} de ` +
         `Imposto de Renda. Descontos como vale-transporte, plano de saúde e consignado reduzem ainda mais esse valor.`
    },
    {
      q: `Quem ganha R$ ${fmtInt(v)} paga Imposto de Renda?`,
      a: r.irrf === 0
        ? `Não. Em 2026, com a redução da Lei nº 15.270/2025, o Imposto de Renda sobre esse salário é zero.`
        : `Sim. O Imposto de Renda Retido na Fonte fica em ${brl(r.irrf)} por mês, já aplicada a redução ` +
          `de ${brl(r.reducaoLei)} prevista na Lei nº 15.270/2025.`
    },
    {
      q: `Qual o valor do 13º salário de quem ganha R$ ${fmtInt(v)}?`,
      a: (() => {
        const d = CE.calcular13(v, 12, 0, 0);
        return `Com o ano completo trabalhado, o 13º bruto é de ${brl(d.bruto13)} e o líquido fica em ` +
               `${brl(d.liquido13)}, já descontados INSS e IR na segunda parcela.`;
      })()
    },
  ];

  const jsonld = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }, null, 2);

  const breadcrumb = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Salário e CLT', item: BASE + '/#salario-clt' },
      { '@type': 'ListItem', position: 3, name: `Salário líquido de R$ ${fmtInt(v)}`, item: `${BASE}/${slug}` },
    ],
  }, null, 2);

  const viz = vizinhos(v).map(n =>
    `<a class="next-step" href="/salario-liquido-de-${slugNum(n)}-reais">` +
    `<span class="ns-title">R$ ${fmtInt(n)} →</span>` +
    `<span class="ns-desc">Líquido de ${brl(CE.calcularSalarioLiquido({ bruto: n }).liquido)}</span></a>`
  ).join('\n        ');

  const d13 = CE.calcular13(v, 12, 0, 0);
  const fer = CE.calcularFerias({ salarioBruto: v, diasFerias: 30 });

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${titulo}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${BASE}/${slug}">
<link rel="icon" type="image/png" sizes="512x512" href="favicon-512.png">
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="favicon-16.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="shortcut icon" href="favicon.ico">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Calculadoras CLT">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${BASE}/${slug}">
<meta property="og:image" content="${BASE}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${titulo}">
<meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="${BASE}/og-image.png">
<link rel="stylesheet" href="assets/style.css">
<script src="assets/analytics.js" defer></script>
<script type="application/ld+json">
${breadcrumb}
</script>
<script type="application/ld+json">
${jsonld}
</script>
</head>
<body>
<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
${NAV}

<main id="conteudo">
  <section style="padding-top:40px;">
    <div class="container prose">
      <nav class="breadcrumb" aria-label="Trilha de navegação"><a href="/">Início</a><span aria-hidden="true">/</span><a href="/#salario-clt">Salário e CLT</a><span aria-hidden="true">/</span><span>Salário líquido de R$ ${fmtInt(v)}</span></nav>
      <span class="eyebrow">Valor calculado</span>
      <h1>Salário líquido de R$ ${fmtInt(v)} em 2026</h1>
      <p class="lede">Quem tem salário bruto de ${brl(v)} recebe <strong>${brl(r.liquido)}</strong> líquidos por mês em 2026, considerando apenas os descontos obrigatórios de INSS e Imposto de Renda.</p>
      <p class="legal-basis"><strong>Base legal:</strong> Art. 20 da Lei nº 8.212/91 (INSS) · Lei nº 9.250/95 e Lei nº 15.270/2025 (IRRF)<br>
      Tabelas conferidas em <time datetime="${HOJE}">${HOJE_EXT}</time>. Veja a <a href="/como-calculamos">metodologia completa</a>.</p>

      <div class="worked-example">
        <header>Composição do salário de ${brl(v)}</header>
        <div class="we-body">
          <div class="we-row"><span>Salário bruto</span><span>${brl(v)}</span></div>
          <div class="we-row neg"><span>(–) INSS</span><span>${brl(r.inss)}</span></div>
          <div class="we-row"><span>= Rendimento tributável</span><span>${brl(v - r.inss)}</span></div>
          <div class="we-row"><span>Imposto pela tabela progressiva</span><span>${brl(r.irrfBruto)}</span></div>
          <div class="we-row"><span>(–) Redução da Lei 15.270/2025</span><span>${brl(r.reducaoLei)}</span></div>
          <div class="we-row neg"><span>(–) IRRF a pagar</span><span>${brl(r.irrf)}</span></div>
          <div class="we-row total"><span>Salário líquido</span><span>${brl(r.liquido)}</span></div>
        </div>
      </div>

      <div class="next-steps">
        <h3>Simular com os seus dados</h3>
        <p class="ns-intro">Tem dependentes, vale-transporte ou plano de saúde? Abra a calculadora com esse valor já preenchido.</p>
        <div class="ns-grid">
          <a class="next-step" href="/?bruto=${v}"><span class="ns-title">Calculadora completa →</span><span class="ns-desc">Ajuste dependentes e outros descontos.</span><span class="ns-prefilled">bruto de ${brl(v)} preenchido</span></a>
          <a class="next-step" href="/calculadora-13-salario?bruto=${v}"><span class="ns-title">13º salário →</span><span class="ns-desc">Líquido de ${brl(d13.liquido13)} com o ano completo.</span><span class="ns-prefilled">salário preenchido</span></a>
          <a class="next-step" href="/calculadora-ferias?bruto=${v}"><span class="ns-title">Férias + 1/3 →</span><span class="ns-desc">Líquido de ${brl(fer.liquido)} com 30 dias.</span><span class="ns-prefilled">salário preenchido</span></a>
          <a class="next-step" href="/calculadora-rescisao-clt?bruto=${v}"><span class="ns-title">Rescisão →</span><span class="ns-desc">Quanto receberia numa demissão.</span><span class="ns-prefilled">salário preenchido</span></a>
        </div>
      </div>

      <div class="ad-unit" data-ad-position="pos-resultado">
        <span class="ad-label">Publicidade</span>
        <!-- ADSENSE: cole aqui a unidade de anúncio "pos-resultado" -->
        <div class="ad-slot">Anúncio · após o resultado</div>
      </div>

      <h2>Por que o desconto dá exatamente esse valor</h2>
${contexto(v, r)}

      <h2>O mesmo salário com dependentes</h2>
      <p>Cada dependente deduz R$ 189,59 da base de cálculo do Imposto de Renda. Como alternativa, existe o desconto simplificado de R$ 607,20, que substitui todas as deduções. A lei manda aplicar a opção mais vantajosa, e é isso que a tabela abaixo faz — a última coluna mostra qual foi usada em cada caso.</p>
      <div class="table-scroll"><table class="data-table">
        <thead><tr><th>Situação</th><th>INSS</th><th>IRRF</th><th>Líquido</th><th>Dedução aplicada</th></tr></thead>
        <tbody>
${linhaDependentes(v)}
        </tbody>
      </table></div>

      <h2>Quanto rendem as outras verbas com esse salário</h2>
      <div class="table-scroll"><table class="data-table">
        <thead><tr><th>Verba</th><th>Valor bruto</th><th>Valor líquido</th></tr></thead>
        <tbody>
          <tr><td>Salário mensal</td><td>${brl(v)}</td><td>${brl(r.liquido)}</td></tr>
          <tr><td>13º salário (ano completo)</td><td>${brl(d13.bruto13)}</td><td>${brl(d13.liquido13)}</td></tr>
          <tr><td>Férias de 30 dias + 1/3</td><td>${brl(fer.totalBrutoTributavel)}</td><td>${brl(fer.liquido)}</td></tr>
          <tr><td>Depósito mensal do FGTS (8%)</td><td>${brl(CE.round2(v * 0.08))}</td><td>—</td></tr>
        </tbody>
      </table></div>
      <p>O FGTS não é desconto: é um valor depositado pela empresa por fora, em conta vinculada na Caixa em seu nome. Em um ano de contrato, esse salário acumula cerca de ${brl(CE.round2(v * 0.08 * 13))} de depósitos, já contando o FGTS sobre o 13º.</p>

      <div class="next-steps">
        <h3>Valores próximos</h3>
        <p class="ns-intro">Comparando faixas salariais vizinhas.</p>
        <div class="ns-grid">
        ${viz}
        </div>
      </div>

      <h2>Perguntas frequentes</h2>
${faq.map(f => `      <details class="faq">
        <summary>${f.q}</summary>
        <p>${f.a}</p>
      </details>`).join('\n')}

      <div class="callout warn">
        Os valores desta página consideram apenas os descontos obrigatórios de INSS e Imposto de Renda. Vale-transporte, coparticipação em plano de saúde, empréstimo consignado, adiantamentos e contribuição sindical reduzem ainda mais o valor recebido. Adicionais de insalubridade, periculosidade e horas extras, ao contrário, aumentam a base de cálculo. Use a <a href="/?bruto=${v}">calculadora completa</a> para o seu caso.
      </div>

      <div class="author-box">
        <div class="ab-avatar">CC</div>
        <div>
          <p class="ab-name">Equipe Calculadoras CLT</p>
          <p class="ab-role">Conteúdo e metodologia de cálculo</p>
          <p class="ab-meta">Os valores desta página são calculados pelo mesmo motor das calculadoras do site, descrito em <a href="/como-calculamos">Como calculamos</a>. Parâmetros revisados em setembro de 2026. Conteúdo educacional — não substitui a orientação de um contador ou advogado. Encontrou uma divergência? <a href="/contato">Avise a gente</a>.</p>
        </div>
      </div>

      <div class="ad-unit" data-ad-position="fim-conteudo">
        <span class="ad-label">Publicidade</span>
        <!-- ADSENSE: cole aqui a unidade de anúncio "fim-conteudo" -->
        <div class="ad-slot">Anúncio · fim do artigo</div>
      </div>
    </div>
  </section>
</main>
${RODAPE}
</body>
</html>
`;
}

/* ---------- Execução ---------- */
let n = 0;
const gerados = [];
for (const v of VALORES) {
  const slug = `salario-liquido-de-${slugNum(v)}-reais`;
  fs.writeFileSync(path.join(DIR, slug + '.html'), pagina(v), 'utf8');
  gerados.push(slug);
  n++;
}

/* Acrescenta as páginas geradas ao sitemap, sem duplicar */
const smPath = path.join(DIR, 'sitemap.xml');
let sm = fs.readFileSync(smPath, 'utf8');
sm = sm.replace(/\s*<url><loc>[^<]*salario-liquido-de-[^<]*<\/loc>[^]*?<\/url>/g, '');
const novas = gerados.map(s =>
  `  <url><loc>${BASE}/${s}</loc><lastmod>${HOJE}</lastmod>` +
  `<changefreq>yearly</changefreq><priority>0.5</priority></url>`).join('\n');
sm = sm.replace('</urlset>', novas + '\n</urlset>');
fs.writeFileSync(smPath, sm, 'utf8');

console.log(`${n} páginas de valor geradas e adicionadas ao sitemap:`);
gerados.forEach(s => {
  const v = parseInt(s.match(/de-(\d+)-/)[1], 10);
  const r = CE.calcularSalarioLiquido({ bruto: v });
  console.log(`  /${s.padEnd(38)} bruto ${brl(v).padStart(13)} -> líquido ${brl(r.liquido)}`);
});
