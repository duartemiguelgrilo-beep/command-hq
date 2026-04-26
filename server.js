const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(cors({
  origin: process.env.FRONTEND_URL || '*', // em produção, mete o teu domínio Emergent
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));

// Serve o frontend estático (index.html) na raiz
const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    api_configured: !!process.env.ANTHROPIC_API_KEY
  });
});

// ─── RATE LIMITING SIMPLES ───────────────────────────────────────────────────
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minuto
const RATE_LIMIT_MAX = 30; // max 30 pedidos por minuto por IP

function rateLimit(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const now = Date.now();

  if (!rateLimitMap.has(ip)) {
    rateLimitMap.set(ip, { count: 1, start: now });
    return next();
  }

  const record = rateLimitMap.get(ip);
  if (now - record.start > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(ip, { count: 1, start: now });
    return next();
  }

  if (record.count >= RATE_LIMIT_MAX) {
    return res.status(429).json({
      error: 'Demasiados pedidos. Aguarda um momento e tenta novamente.'
    });
  }

  record.count++;
  next();
}

// ─── VALIDAÇÃO DO PAYLOAD ─────────────────────────────────────────────────────
function validatePayload(req, res, next) {
  const { model, messages, system, max_tokens } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Campo messages inválido ou em falta.' });
  }

  if (messages.length > 50) {
    return res.status(400).json({ error: 'Histórico demasiado longo (máx 50 mensagens).' });
  }

  // Garante que só usamos o modelo permitido
  req.body.model = 'claude-sonnet-4-20250514';

  // Limita max_tokens
  req.body.max_tokens = Math.min(max_tokens || 1000, 2000);

  next();
}

// ─── PROXY ANTHROPIC API ──────────────────────────────────────────────────────
app.post('/api/chat', rateLimit, validatePayload, async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: 'API key não configurada. Define ANTHROPIC_API_KEY no ficheiro .env'
    });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: req.body.model,
        max_tokens: req.body.max_tokens,
        system: req.body.system || '',
        messages: req.body.messages
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Erro Anthropic API:', data);
      return res.status(response.status).json({
        error: data.error?.message || 'Erro da API Anthropic'
      });
    }

    res.json(data);

  } catch (err) {
    console.error('Erro no proxy:', err.message);
    res.status(500).json({ error: 'Erro interno do servidor. Tenta novamente.' });
  }
});

// ─── ROTA FALLBACK (SPA) ──────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── START ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║     Command HQ — Backend Online          ║
║     http://localhost:${PORT}               ║
║                                          ║
║  API Key: ${process.env.ANTHROPIC_API_KEY ? '✓ Configurada' : '✗ Em falta (.env)'}             ║
╚══════════════════════════════════════════╝
  `);
});
