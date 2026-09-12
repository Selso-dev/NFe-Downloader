# Calculadoras CLT — site pronto para publicar

Site estático (HTML/CSS/JS puro, sem build step) com 14 calculadoras
trabalhistas e tributárias, 2 tabelas de referência, 1 calendário e 25
páginas de valores pré-calculados, pronto para hospedar e monetizar com
Google AdSense.

---

## ⚠️ FAÇA ISTO ANTES DE PEDIR APROVAÇÃO NO ADSENSE

### 1. Confira as fórmulas contra um caso real seu

O motor de cálculo foi auditado e sete bugs foram corrigidos (lista abaixo),
e os 101 valores citados no conteúdo foram conferidos contra ele. Ainda assim,
nada substitui comparar com um documento de verdade: pegue um holerite seu e
um TRCT que você conheça e confira linha a linha.

### 2. Substitua os espaços reservados de anúncio

Cada `<div class="ad-slot">` é um placeholder visual. Troque pelo
`<ins class="adsbygoogle">` real do AdSense, mantendo o `<div class="ad-unit">`
e o rótulo "Publicidade" em volta — o `.ad-unit` já reserva a altura do
anúncio para não gerar CLS.

### 3. Crie o e-mail de contato do domínio

A página `/contato` aponta para `contato@seudominio.com.br`. Esse endereço
precisa existir e receber mensagens antes de pedir a aprovação — quase todo
registrador e hospedagem oferece redirecionamento de e-mail sem custo.
Uma página de contato que não funciona conta contra o site na análise.

---

## Sobre a autoria do site

O site é publicado sem assinatura individual, por opção. A página `/sobre`
assume isso de forma explícita: em vez de pedir confiança em um nome, ela
aponta para a transparência do método — a página `/como-calculamos` com todas
as fórmulas e a base legal de cada uma, o motor de cálculo em arquivo aberto e
legível, a data de revisão visível em cada página e o convite para reportar
divergências.

Vale saber o que isso custa. Este é um nicho YMYL (dinheiro e direito), em que
o Google avalia experiência, especialização, autoridade e confiabilidade com
peso extra. Concorrentes que exibem um autor real, com formação declarada ou
revisão técnica de contador ou advogado, partem de uma posição melhor na
disputa por termos de alto volume. A transparência de método compensa parte
disso, não tudo.

Se um dia mudar de ideia, o caminho é curto: em `sobre.html`, a seção "Quem
escreve e revisa" é o único lugar a alterar, e o bloco `.author-box` que
aparece no rodapé de cada página já está pronto para receber um nome.

**Nunca invente credenciais ou revisores.** Alegação falsa de autoria viola a
política do AdSense e destrói exatamente a confiança que a página deveria
construir. Não ter autor é uma escolha legítima; ter um autor fictício, não.

---

## Correções no motor de cálculo (`assets/calc-engine.js`)

Sete bugs de cálculo foram encontrados e corrigidos. Todos estão comentados
no código, com a base legal.

| # | Problema | Efeito | Correção |
|---|---|---|---|
| 1 | **A isenção da Lei 15.270/2025 não se cumpria.** O desconto simplificado só era aplicado se o usuário marcasse uma caixa, e sem ele a redução de R$ 312,89 não zerava o imposto. | Quem não tem dependentes aparecia pagando IR dentro da faixa que a lei isenta | A dedução passou a ser automática, sempre pela opção mais vantajosa (ver abaixo) |
| 2 | **Abono de férias somava em vez de subtrair.** 30 dias gozados + 10 vendidos pagavam 40 dias de um período de 30. | Superestimava as férias em ~33% | Os 10 dias vendidos agora saem dos gozados (art. 143 da CLT) |
| 3 | **Férias indenizadas eram tributadas na rescisão.** | Cobrava INSS e IR indevidos, reduzindo o líquido do trabalhador | Removidas da base tributável — art. 28, §9º, "d" da Lei 8.212/91 e Súmula 386 do STJ |
| 4 | **CLT×PJ contava as férias em dobro.** Somava salário inteiro ÷ 12 como benefício, mas esse salário já estava nos 12 meses. | Inflava o lado CLT em ~R$ 5.000/ano num salário de R$ 5.000 | Só o terço constitucional conta como dinheiro extra |
| 5 | **INSS do plano simplificado caía abaixo do mínimo** para quem declarava rendimento menor. | Valor de contribuição impossível | Base fixada em 1 salário mínimo (art. 21, §2º, I da Lei 8.212/91) |
| 6 | **13º da rescisão ignorava dependentes** no cálculo do IR. | IR do 13º maior que o devido | Dedução por dependente aplicada também ao 13º |
| 7 | **As duas estimativas de FGTS divergiam entre si.** A calculadora de FGTS e a de rescisão tinham contas próprias e davam resultados diferentes para o mesmo contrato. | Diferença de 10% a 12% entre páginas do mesmo site | Unificadas numa única função (`estimarSaldoFGTS`), usada pelas duas |

INSS, salário líquido e seguro-desemprego foram auditados e já estavam
corretos — inclusive a consistência interna das faixas do seguro-desemprego,
conferida contra a tabela oficial vigente desde janeiro de 2026.

### Sobre o bug nº 1 — o mais importante

O art. 3º-A da Lei nº 9.250/95, incluído pela Lei nº 15.270/2025, diz que até
R$ 5.000 de **rendimentos tributáveis sujeitos à incidência mensal** a redução
se dá "de modo que o imposto devido seja zero". Os R$ 312,89 são o **teto**
dessa redução, não um valor fixo.

Esse teto só zera o imposto porque, em R$ 5.000 e **com o desconto
simplificado aplicado**, o imposto apurado é exatamente R$ 312,89:

```
(5.000,00 − 607,20) × 22,5% − 675,49 = 312,89
```

O desconto simplificado é alternativo às deduções legais e deve ser aplicado
quando for mais vantajoso — não é uma opção que o trabalhador precise pedir.
Como o motor só o usava mediante uma caixa marcada, a promessa de isenção da
lei não se cumpria no cálculo padrão.

Agora todas as calculadoras escolhem sozinhas entre R$ 189,59 por dependente
e o desconto simplificado de R$ 607,20, e mostram no resultado qual foi usada.
Com isso a isenção passa a valer, como manda a lei, até um salário bruto de
**R$ 5.583,18** — ponto em que o rendimento tributável chega aos R$ 5.000.
(A partir do quarto dependente, a dedução por dependentes supera o
simplificado e o motor troca automaticamente.)

As caixas "usar desconto simplificado" foram removidas da home, da calculadora
de IRRF e da de salário bruto, porque a escolha deixou de ser do usuário.

### Sobre o bug nº 7 — as duas estimativas de FGTS

A calculadora de FGTS e a estimativa dentro da rescisão davam números
diferentes para o mesmo contrato — de 10% a 12% de diferença. Três causas:

1. **O FGTS do 13º.** A rescisão aplicava o fator 13/12; a calculadora de FGTS
   não. O FGTS incide sobre a remuneração e o 13º é remuneração (art. 15 da
   Lei nº 8.036/90), então o ano tem **13 depósitos, não 12**. A rescisão
   estava certa; a calculadora de FGTS subestimava em 8,33%.
2. **A contagem de meses.** A rescisão dividia o total de dias por 30,44; a de
   FGTS contava meses civis mais a fração de dias. A segunda é mais precisa.
3. **A base.** A rescisão usava a remuneração completa (com horas extras e
   adicionais habituais, que é o correto); a de FGTS usava só o salário base.

Agora existe **uma única função** — `estimarSaldoFGTS` — usada pelas duas
páginas. Não é mais possível divergirem, porque o cálculo é o mesmo. A única
diferença legítima que resta é a data final: na rescisão a referência é a data
projetada, já com os dias de aviso prévio somados, porque o aviso também sofre
incidência de FGTS.

O resultado da calculadora de FGTS agora mostra os depósitos sobre o salário e
sobre o 13º em linhas separadas, para o valor ficar transparente.

## Correções de citação legal

Duas citações estavam erradas — uma delas já vinha do site original.

| Onde | Estava | Correto |
|---|---|---|
| Rescisão (FAQ e texto), metodologia, comentário no motor | "o aviso prévio integra o tempo de serviço — **Súmula 305 do TST**" | A Súmula 305 trata de **incidência de FGTS** sobre o aviso prévio. A base correta é o **art. 487, §1º da CLT**, com a **OJ 82 da SDI-1 do TST** para a data de saída na CTPS |
| Metodologia e comentário no motor | Isenção de IR das férias indenizadas atribuída também ao **Ato Declaratório PGFN nº 6/2006** | Esse ato trata do **abono pecuniário** (art. 143 da CLT), não das férias indenizadas. A base é a **Súmula 386 do STJ** |

Verificadas em fonte primária: a Súmula 386 do STJ ("São isentas de imposto de
renda as indenizações de férias proporcionais e o respectivo adicional"), a
alínea "d" do art. 28, §9º da Lei nº 8.212/91, a tabela do seguro-desemprego
de 2026 e a cota do salário-família (Portaria Interministerial MPS/MF nº 13,
de 9 de janeiro de 2026).

---

## Mudanças estruturais

### URLs sem `.html`

Todos os links, canonicals, `og:url` e o sitemap agora usam `/calculadora-ferias`
em vez de `/calculadora-ferias.html`. Isso protege o site de perder toda a
autoridade acumulada no dia em que você migrar de plataforma.

Os arquivos continuam com a extensão `.html` no disco — quem faz a tradução é
a hospedagem. Já deixei configurado para as três opções mais comuns:

- **Netlify / Cloudflare Pages:** `_redirects` + `netlify.toml`
- **Vercel:** `vercel.json` (com `cleanUrls: true`)
- **Apache / hospedagem compartilhada:** `.htaccess`

Suba a pasta inteira e o arquivo certo é usado automaticamente.

### A home virou a calculadora de salário líquido

Antes a home era um menu de links — desperdiçando a página com mais autoridade
do domínio. Agora ela **é** a calculadora de salário líquido (a palavra-chave
de maior volume do nicho), com o hub de categorias logo abaixo.

A antiga `calculadora-salario-liquido.html` foi removida e redireciona 301 para
a home, para as duas não competirem entre si.

### Encadeamento das calculadoras

Este é o item de maior impacto em receita. Calculadora sofre de 1 pageview por
sessão: a pessoa pega o número e sai. Agora cada resultado oferece o próximo
passo lógico do fluxo real — *rescisão → seguro-desemprego → FGTS → aviso prévio* —
com os valores **já preenchidos**, reaproveitando o `prefillFromQuery` que já
existia e não estava sendo usado para isso.

Se levar as páginas por sessão de 1,2 para 2,0, é mais receita que o mesmo
tráfego dobrado. A lógica está em `renderNextSteps()` no `main.js` e num bloco
`NEXT-STEPS-BLOCK` no fim de cada calculadora.

### 25 páginas de valores pré-calculados

Geradas por `gerar-paginas-salario.js`, que usa o **próprio** `calc-engine.js`
do site — então os números nunca divergem das calculadoras. Cada página traz o
cálculo resolvido, uma tabela comparando com 1, 2 e 3 dependentes, as outras
verbas com aquele salário, links para valores vizinhos e texto de contexto
próprio da faixa.

Para regenerar depois de atualizar as tabelas:

```bash
node gerar-paginas-salario.js
```

O script também atualiza o `sitemap.xml` sozinho.

> **Não aumente muito a lista de valores.** 25–40 páginas com contexto próprio
> funcionam; 300 páginas quase idênticas viram conteúdo raso e o Google pune o
> site inteiro. A lista fica no topo do script.

### Nova página `/como-calculamos`

Metodologia completa: parâmetros de 2026, cada fórmula, o artigo de lei por
trás de cada regra, o que é tributado e o que é isento, e as simplificações
assumidas — declaradas abertamente. É um sinal forte de E-E-A-T e quase
ninguém no nicho faz.

### Schema, base legal e trilha de navegação

- `BreadcrumbList` em todas as páginas (ainda aparece no resultado e melhora o CTR)
- `WebApplication` nas calculadoras, `Organization` na home, `TechArticle` na metodologia
- `dateModified` no schema
- A linha genérica "Fonte: gov.br" virou a base legal específica de cada cálculo
- Caixa de autoria em todas as páginas de conteúdo

O `FAQPage` foi mantido, mas não conte com ele: desde 2023 o Google praticamente
só exibe rich result de FAQ para sites de autoridade governamental e de saúde.

---

## Correções de layout

Duas quebras visuais que **já existiam** no site original:

**Menu mobile sobrepondo o conteúdo.** O `.site-header` usa `backdrop-filter`, e
um ancestral com `backdrop-filter` passa a ser o bloco de contenção dos
descendentes `position:fixed`. O menu ficava preso dentro da faixa de 49px do
cabeçalho em vez de cobrir a tela. Refeito com `position:absolute` relativo ao
header e alternância por `visibility`/`opacity`.

> Cuidado ao editar esse bloco no CSS: o shorthand `inset` zera `top`/`bottom`,
> então ele precisa vir **antes** das propriedades individuais, nunca depois.

**Tabelas estourando a largura no celular.** As tabelas de 4–5 colunas faziam a
página inteira rolar na horizontal. Agora cada uma fica dentro de um
`.table-scroll` e rola sozinha.

---

## Densidade de anúncios

- **Home:** reduzida de 4 para 2 unidades. Home com pouco texto e muito anúncio
  é o padrão clássico de ação manual contra site pequeno.
- **Calculadoras curtas (<700 palavras):** 2 unidades — `pos-resultado`
  (a de maior RPM) e `fim-conteudo`.
- **Páginas longas** (rescisão, FGTS, metodologia, páginas de valor): 2 a 3.
- **Nenhum anúncio** dentro do formulário, colado no botão "Calcular" ou dentro
  do card de resultado. Cliques acidentais perto de botão são a causa nº 1 de
  suspensão de conta em sites de calculadora.

Conforme o conteúdo das páginas curtas crescer, dá para voltar a 3 unidades.

---

## Passo a passo para publicar

1. **Registrar um domínio** (ex.: `suacalculadoraclt.com.br`) no Registro.br.
2. **Trocar o domínio nos arquivos.** Substitua `https://www.suacalculadoraclt.com.br`
   pelo seu domínio real em todos os `.html`, no `sitemap.xml` e no `robots.txt`:
   ```bash
   grep -rl 'suacalculadoraclt.com.br' . | xargs sed -i 's|suacalculadoraclt\.com\.br|SEUDOMINIO.com.br|g'
   ```
3. **Hospedar.** Netlify, Vercel, Cloudflare Pages (todos com plano grátis) ou
   qualquer hospedagem compartilhada via FTP.
4. **Registrar no Google Search Console** e enviar o `sitemap.xml`.
5. **Ativar o Analytics:** em `assets/analytics.js`, troque `G-XXXXXXXXXX` pelo
   seu Measurement ID e descomente as linhas marcadas com "ATIVAR:".
6. **Preencher a autoria** em `sobre.html` (item 1 do topo deste arquivo).
7. **Pedir aprovação no AdSense**, com o site já no ar e indexado.
8. Depois de aprovado: colar o Publisher ID no `ads.txt`, substituir os
   `.ad-slot` pelas unidades reais e ativar **Anúncios de âncora** e **Anúncios
   entre páginas** nas configurações de Anúncios Automáticos (o anchor ad
   mobile sozinho costuma somar 20–30% de RPM).

---

## Manutenção anual (importante)

As tabelas mudam todo janeiro. Atualize as constantes no topo de
`assets/calc-engine.js`:

`SALARIO_MINIMO_2026`, `INSS_FAIXAS_2026`, `INSS_TETO_2026`,
`INSS_DESCONTO_MAXIMO_2026`, `IRRF_FAIXAS_2026`,
`IRRF_DEDUCAO_DEPENDENTE_2026`, `IRRF_DESCONTO_SIMPLIFICADO_2026`,
`reducaoLei15270(...)`, `SEGURO_DESEMPREGO_PISO_2026`,
`SEGURO_DESEMPREGO_TETO_2026`, `SALARIO_FAMILIA_COTA_2026`,
`SALARIO_FAMILIA_TETO_2026` e as faixas de `calcularSeguroDesemprego`.

Depois:

1. Atualize as tabelas visíveis em `tabela-inss-2026.html`, `tabela-irrf-2026.html`,
   `como-calculamos.html` e no corpo das calculadoras.
2. Troque "2026" pelo ano vigente nos títulos, meta descriptions e na linha
   "Tabelas conferidas em".
3. Rode `node gerar-paginas-salario.js` para recriar as páginas de valor.
4. Atualize `<lastmod>` no `sitemap.xml` e os `dateModified` do schema.

Manter isso em dia é o que diferencia este site dos concorrentes desatualizados —
e é um fator de confiança forte para o Google.

---

## Estrutura de arquivos

```
index.html                          home = calculadora de salário líquido + hub
calculadora-*.html                  13 calculadoras
tabela-inss-2026.html               referência
tabela-irrf-2026.html               referência
calendario-clt-2026.html            datas do ano
como-calculamos.html                metodologia (E-E-A-T)
salario-liquido-de-*-reais.html     25 páginas geradas
sobre / contato / politica-de-privacidade
gerar-paginas-salario.js            gerador das páginas de valor
assets/
  style.css                         design system
  calc-engine.js                    todas as fórmulas e tabelas
  main.js                           menu, máscara, compartilhar, donut, encadeamento
  analytics.js                      stub do GA4, desativado por padrão
  fonts/                            Manrope, Inter, IBM Plex Mono
_redirects, netlify.toml, vercel.json, .htaccess    URLs limpas + 301
robots.txt, sitemap.xml, ads.txt
```

Todos os cálculos rodam no navegador do visitante — nenhum dado de salário
trafega pela internet ou é armazenado.

---

## Como conferir que nada quebrou

O site foi validado com:

- **Estrutura HTML** — aninhamento, fechamento de tags e ids duplicados nas 45 páginas
- **Links internos** — 1.881 links verificados, nenhum quebrado
- **JSON-LD** — 96 blocos de schema, todos JSON válido
- **Navegador real (Chromium)** — as 14 calculadoras carregam, calculam, aplicam a
  máscara monetária e montam o encadeamento sem nenhum erro de JavaScript
- **Encadeamento ponta a ponta** — sair da home com um valor e chegar na
  calculadora seguinte já preenchida
- **Mobile a 390px** — sem rolagem horizontal em nenhuma página
- **Números do conteúdo** — os 101 valores citados nos exemplos conferidos contra o motor

Ao mexer no motor de cálculo, vale refazer pelo menos o teste do navegador antes
de publicar.

## Profundidade do conteúdo

Todas as páginas foram aprofundadas com o mesmo padrão: um **exemplo resolvido
com números reais** (calculados pelo próprio motor do site, nunca inventados)
e as perguntas que a pessoa faz *depois* de ver o resultado.

| Página | Antes | Agora |
|---|---|---|
| Rescisão CLT | 450 | 1.907 |
| FGTS | 704 | 1.545 |
| IRRF | 580 | 1.331 |
| Hora extra | 584 | 1.314 |
| INSS | 581 | 1.289 |
| Férias | 574 | 1.282 |
| CLT x PJ | 553 | 1.280 |
| Aviso prévio | 547 | 1.235 |
| Seguro-desemprego | 532 | 1.144 |
| Salário bruto | 516 | 1.142 |
| 13º salário | 498 | 1.120 |
| INSS autônomo/MEI | 468 | 1.104 |
| Tabela INSS | 465 | 930 |
| Calendário CLT | 344 | 923 |
| Tabela IRRF | 415 | 870 |

Os **101 valores monetários** citados no conteúdo foram conferidos um a um
contra o motor de cálculo — nenhum número do texto diverge do que a
calculadora mostra. O script dessa conferência vale reexecutar sempre que as
tabelas mudarem de ano, porque os exemplos ficam desatualizados junto.

Com o conteúdo maior, a terceira unidade de anúncio voltou às páginas com mais
de 1.000 palavras, mantendo a proporção de aproximadamente **1 anúncio a cada
400 palavras**. Tabelas e calendário seguem com 2, e as 25 páginas de valor
também.

## O que ainda vale fazer

Em ordem de retorno:

1. **Conteúdo sazonal:** 13º em out–dez, IR em mar–mai, férias em dez–jan,
   rescisão o ano todo.
2. **Monetização além do AdSense.** Quem acabou de simular a rescisão está no
   momento comercial perfeito. Um lead de advogado trabalhista vale muito mais
   que R$ 5 de RPM. Considere parceria com escritório, afiliados de conta
   digital e antecipação de FGTS, e uma newsletter. Costuma render de 3 a 10
   vezes o AdSense no mesmo tráfego.
3. **Ezoic ou Mediavine** quando o tráfego crescer — RPM mais alto que o AdSense.
