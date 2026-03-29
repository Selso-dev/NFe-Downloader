/**
 * NFe Downloader - Backend
 * node server.js
 * Dependências: npm install express multer axios archiver dotenv express-rate-limit helmet
 */

require('dotenv').config();

const express   = require('express');
const multer    = require('multer');
const fs        = require('fs');
const https     = require('https');
const axios     = require('axios');
const archiver  = require('archiver');
const path      = require('path');
const zlib      = require('zlib');
const rateLimit = require('express-rate-limit');
const helmet    = require('helmet');

// ── Configuração ──────────────────────────────────────────────────────────────

const PORT   = process.env.PORT   || 3000;
const TP_AMB = process.env.TP_AMB || '1';
const C_UF   = process.env.C_UF   || '27';
const NFE_URL =
  TP_AMB === '2'
    ? 'https://hom.nfe.fazenda.gov.br/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx'
    : 'https://www1.nfe.fazenda.gov.br/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx';

console.log('=== CONFIGURAÇÃO CARREGADA ===');
console.log('TP_AMB :', TP_AMB);
console.log('C_UF   :', C_UF);
console.log('URL    :', NFE_URL);
console.log('CNPJ   : (dinâmico — enviado por requisição)');
console.log('==============================');

// ── Pastas ────────────────────────────────────────────────────────────────────

['xml', 'zip'].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir);
});

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();

app.use(helmet());

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_URL || 'http://localhost:5173');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use('/baixar', rateLimit({
  windowMs : 15 * 60 * 1000,
  max      : 30,
  message  : { erro: 'Muitas requisições. Tente novamente mais tarde.' },
}));

// ── Upload ────────────────────────────────────────────────────────────────────

const upload = multer({
  storage : multer.memoryStorage(),
  limits  : { fileSize: 5 * 1024 * 1024 },
  fileFilter (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.pfx' || ext === '.p12') return cb(null, true);
    cb(new Error('Apenas certificados .pfx ou .p12 são aceitos.'));
  },
});

// ── Validações ────────────────────────────────────────────────────────────────

const CHAVE_REGEX = /^\d{44}$/;
const CNPJ_REGEX  = /^\d{14}$/;

function validarChaves(chaves) {
  if (!Array.isArray(chaves) || chaves.length === 0)
    throw new Error('Nenhuma chave informada.');
  if (chaves.length > 50)
    throw new Error('Máximo de 50 chaves por requisição.');
  for (const c of chaves) {
    if (!CHAVE_REGEX.test(c))
      throw new Error(`Chave inválida (deve ter 44 dígitos): ${c}`);
  }
}

function validarCNPJ(cnpj) {
  if (!CNPJ_REGEX.test(cnpj))
    throw new Error('CNPJ inválido. Informe 14 dígitos numéricos.');
}

// ── Extrai XML do envelope SOAP ───────────────────────────────────────────────
// A SEFAZ retorna o XML da NF-e comprimido em gzip e codificado em Base64
// dentro da tag <docZip> na resposta SOAP.

function extrairXmlDoSoap(soapBody) {
  // 1. Verifica código de status
  const cStatMatch = soapBody.match(/<cStat>(\d+)<\/cStat>/);
  const cStat = cStatMatch ? cStatMatch[1] : null;

  const xMotivoMatch = soapBody.match(/<xMotivo>([^<]+)<\/xMotivo>/);
  const xMotivo = xMotivoMatch ? xMotivoMatch[1] : 'sem motivo';

  console.log(`[SEFAZ] cStat: ${cStat} | xMotivo: ${xMotivo}`);

  // Código 138 = Documento localizado com sucesso
  if (cStat !== '138') {
    throw new Error(`SEFAZ: ${xMotivo} (cStat ${cStat})`);
  }

  // 2. Extrai o conteúdo Base64 do <docZip>
  const docZipMatch = soapBody.match(/<docZip[^>]*>([^<]+)<\/docZip>/);
  if (!docZipMatch) {
    throw new Error('Tag <docZip> não encontrada na resposta da SEFAZ.');
  }

  const base64 = docZipMatch[1].trim();

  // 3. Decodifica Base64 → Buffer gzip
  const gzipBuffer = Buffer.from(base64, 'base64');

  // 4. Descomprime gzip → XML string
  const xmlBuffer = zlib.gunzipSync(gzipBuffer);
  const xml = xmlBuffer.toString('utf-8');

  return xml;
}

// ── SOAP ──────────────────────────────────────────────────────────────────────

function montarSOAP(chave, cnpj) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soap12:Envelope
  xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <soap12:Body>
    <nfeDistDFeInteresse xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeDistribuicaoDFe">
      <nfeDadosMsg>
        <distDFeInt xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01">
          <tpAmb>${TP_AMB}</tpAmb>
          <cUFAutor>${C_UF}</cUFAutor>
          <CNPJ>${cnpj}</CNPJ>
          <consChNFe>
            <chNFe>${chave}</chNFe>
          </consChNFe>
        </distDFeInt>
      </nfeDadosMsg>
    </nfeDistDFeInteresse>
  </soap12:Body>
</soap12:Envelope>`;
}

// ── Rota principal ────────────────────────────────────────────────────────────

app.post('/baixar', upload.single('certificado'), async (req, res) => {
  if (!req.file)        return res.status(400).json({ erro: 'Certificado não enviado.' });
  if (!req.body.senha)  return res.status(400).json({ erro: 'Senha não informada.' });
  if (!req.body.cnpj)   return res.status(400).json({ erro: 'CNPJ não informado.' });
  if (!req.body.chaves) return res.status(400).json({ erro: 'Chaves não informadas.' });

  const cnpj = req.body.cnpj.replace(/\D/g, '');
  try { validarCNPJ(cnpj); } catch (e) {
    return res.status(400).json({ erro: e.message });
  }

  let chaves;
  try {
    chaves = JSON.parse(req.body.chaves);
    validarChaves(chaves);
  } catch (e) {
    return res.status(400).json({ erro: e.message });
  }

  console.log(`[REQUEST] CNPJ: ${cnpj} | Chaves: ${chaves.length}`);

  // Carrega certificado
  let httpsAgent;
  try {
    httpsAgent = new https.Agent({
      pfx               : req.file.buffer,
      passphrase        : req.body.senha,
      rejectUnauthorized: false,
    });
    console.log('[CERT] Carregado com sucesso');
  } catch (e) {
    console.error('[CERT] Erro:', e.message);
    return res.status(400).json({ erro: 'Certificado inválido ou senha incorreta.' });
  }

  const timestamp = Date.now();
  const xmlDir    = path.join('xml', String(timestamp));
  fs.mkdirSync(xmlDir, { recursive: true });

  const resultados = [];

  for (const chave of chaves) {
    console.log(`[SEFAZ] Consultando: ${chave}`);
    try {
      // 1. Chama a SEFAZ
     const response = await axios.post(NFE_URL, montarSOAP(chave, cnpj), {
        httpsAgent,
        headers          : { 'Content-Type': 'application/soap+xml; charset=utf-8' },
        timeout          : 30_000,
        decompress       : false,
        responseType     : 'text',
        transformResponse: [data => data],
      });

      // 2. Extrai e descomprime o XML da NF-e do envelope SOAP
      const xmlNFe = extrairXmlDoSoap(response.data);
      // 3. Salva o XML puro da NF-e
      fs.writeFileSync(path.join(xmlDir, `${chave}.xml`), xmlNFe, 'utf-8');
      console.log(`[OK] XML da NF-e salvo: ${chave}.xml`);
      resultados.push({ chave, status: 'ok' });

    } catch (e) {
      const detalhe = e.response?.status
        ? `HTTP ${e.response.status}`
        : e.message?.slice(0, 60) || e.code || 'erro';

      console.log('=== ERRO ===');
      console.log('Chave   :', chave);
      console.log('Detalhe :', e.message);
      if (e.response?.data) console.log('Body    :', e.response.data);
      console.log('============');

      resultados.push({ chave, status: 'erro', detalhe });
    }
  }

  // Compacta XMLs
  const zipName = `notas_${timestamp}.zip`;
  const zipPath = path.join('zip', zipName);

  try {
    await new Promise((resolve, reject) => {
      const output  = fs.createWriteStream(zipPath);
      const archive = archiver('zip', { zlib: { level: 9 } });
      output.on('close', resolve);
      archive.on('error', reject);
      archive.pipe(output);
      archive.directory(xmlDir, false);
      archive.finalize();
    });
  } catch (e) {
    return res.status(500).json({ erro: 'Erro ao gerar ZIP: ' + e.message });
  }

  fs.rmSync(xmlDir, { recursive: true, force: true });
  setTimeout(() => fs.rm(zipPath, () => {}), 10 * 60 * 1000);

  res.json({
    resultados,
    total  : chaves.length,
    ok     : resultados.filter(r => r.status === 'ok').length,
    erros  : resultados.filter(r => r.status === 'erro').length,
    zipUrl : `/download/${zipName}`,
  });
});

app.use('/download', express.static('zip'));

app.listen(PORT, () =>
  console.log(`[NFe] servidor rodando em http://localhost:${PORT}`)
);