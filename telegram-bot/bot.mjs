#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { FLOWERS, WELCOME_TEXT, HELP_TEXT } from './catalog.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MEDIA_DIR = path.join(HERE, 'media');

function loadEnvFile() {
  const envPath = path.join(HERE, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const raw of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile();

const CHECK_ONLY = process.argv.includes('--check');
const TOKEN = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
const API_BASE = String(process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, '');
const PUBLIC_BASE = String(process.env.PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
const STATE_DIR = process.env.TELEGRAM_BOT_STATE_DIR
  ? path.resolve(String(process.env.TELEGRAM_BOT_STATE_DIR))
  : HERE;
const STATE_PATH = path.join(STATE_DIR, 'state.json');
const MENU_IMAGE = path.join(MEDIA_DIR, 'menu.png');
const API_IP = String(process.env.TELEGRAM_API_IP || '').trim();

if (API_IP) {
  net.setDefaultAutoSelectFamily(false);
  const apiHost = new URL(API_BASE).hostname;
  const originalLookup = dns.lookup;
  dns.lookup = function (hostname, options, callback) {
    if (typeof options === 'function') { callback = options; options = {}; }
    if (hostname !== apiHost) return originalLookup.call(this, hostname, options, callback);
    if (options && options.all) callback(null, [{ address: API_IP, family: 4 }]);
    else callback(null, API_IP, 4);
  };
}

process.on('uncaughtException', err => console.error('uncaughtException:', err && err.stack ? err.stack : err));
process.on('unhandledRejection', err => console.error('unhandledRejection:', err && err.stack ? err.stack : err));

const COMMANDS = [
  { command: 'start', description: 'Открыть сад' },
  ...(PUBLIC_BASE ? [{ command: 'app', description: 'Открыть приложение' }] : []),
  { command: 'help', description: 'Как пользоваться ботом' }
];

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runCheck() {
  let bad = 0;
  console.log('Проверка файлов Telegram-бота:');
  for (const flower of FLOWERS) {
    const filePath = path.join(MEDIA_DIR, flower.file);
    let size = 0;
    try { size = fs.statSync(filePath).size; } catch {}
    const ok = size > 100000 && size < 50 * 1024 * 1024;
    if (!ok) bad++;
    console.log(`${ok ? 'ok' : '!!'}  ${flower.id.padEnd(10)} ${flower.label.padEnd(10)} ${(size / 1e6).toFixed(2)} MB  ${flower.cycle} с`);
  }
  const menuOk = fs.existsSync(MENU_IMAGE) && fs.statSync(MENU_IMAGE).size > 10000;
  if (!menuOk) bad++;
  console.log(`${menuOk ? 'ok' : '!!'}  menu.png ${menuOk ? (fs.statSync(MENU_IMAGE).size / 1e3).toFixed(0) + ' KB' : 'нет'}`);
  if (TOKEN) console.log('токен: найден'); else console.log('токен: пока не задан (это нормально для --check)');
  if (PUBLIC_BASE) console.log('публичный адрес: ' + PUBLIC_BASE);
  if (bad) process.exitCode = 1;
}

let state = { offset: 0, fileIds: {} };
try {
  const parsed = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
  if (parsed && typeof parsed === 'object') {
    state.offset = Number(parsed.offset) || 0;
    state.fileIds = parsed.fileIds && typeof parsed.fileIds === 'object' ? parsed.fileIds : {};
  }
} catch {}

function saveState() {
  try {
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
  } catch (err) {
    console.error('не удалось сохранить состояние:', err.message);
  }
}

function fileFromBuffer(buffer, filename, mimeType) {
  return new File([buffer], filename, { type: mimeType });
}

async function apiCall(method, fields = {}, options = {}) {
  const hasFile = Object.values(fields).some(value => value instanceof Blob);
  let body;
  const headers = {};
  if (hasFile) {
    body = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined || value === null) continue;
      if (value instanceof Blob) body.append(key, value, value.name || 'file');
      else if (typeof value === 'object') body.append(key, JSON.stringify(value));
      else body.append(key, String(value));
    }
  } else {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(fields);
  }
  const response = await fetch(`${API_BASE}/bot${TOKEN}/${method}`, {
    method: 'POST', headers, body, signal: options.signal
  });
  const raw = await response.text();
  let data = null;
  try { data = JSON.parse(raw); } catch {}
  if (!data || !data.ok) {
    const error = new Error(`${method}: ${data?.description || `HTTP ${response.status}`}`);
    error.code = data?.error_code || response.status;
    error.retryAfter = data?.parameters?.retry_after;
    throw error;
  }
  return data.result;
}

function isPrivateChat(chatId) {
  return Number(chatId) > 0;
}

function menuKeyboard(webApp = true) {
  if (!PUBLIC_BASE) return null;
  const url = `${PUBLIC_BASE}/garden/index.html`;
  const button = { text: 'Открыть приложение' };
  if (webApp) button.web_app = { url };
  else button.url = url;
  return { inline_keyboard: [[button]] };
}

async function sendText(chatId, text, keyboard = null) {
  const fields = { chat_id: chatId, text, parse_mode: 'HTML', link_preview_options: { is_disabled: true } };
  if (keyboard) fields.reply_markup = keyboard;
  await apiCall('sendMessage', fields);
}

async function answerCallback(callbackId, text) {
  try {
    await apiCall('answerCallbackQuery', { callback_query_id: callbackId, text: text || undefined });
  } catch (err) {
    console.error('answerCallbackQuery:', err.message);
  }
}

async function sendMenu(chatId) {
  const webApp = isPrivateChat(chatId);
  try {
    const image = await fs.promises.readFile(MENU_IMAGE);
    await apiCall('sendPhoto', {
      chat_id: chatId,
      photo: fileFromBuffer(image, 'menu.png', 'image/png'),
      caption: WELCOME_TEXT,
      parse_mode: 'HTML',
      reply_markup: menuKeyboard(webApp)
    });
  } catch (err) {
    console.error('sendPhoto:', err.message);
    await sendText(chatId, WELCOME_TEXT, menuKeyboard(webApp));
  }
}

async function sendApp(chatId) {
  if (!PUBLIC_BASE) {
    await sendText(chatId, 'Приложение ещё не подключено: нужен HTTPS-адрес сайта.');
    return;
  }
  if (!isPrivateChat(chatId)) {
    await sendText(chatId, 'Приложение открывается в личном чате с ботом.');
    return;
  }
  await sendText(chatId, '<b>Сад</b>\n\nОткрой приложение:', menuKeyboard(true));
}

async function handleMessage(message) {
  const chatId = message?.chat?.id;
  const text = String(message?.text || '').trim();
  if (!chatId || !text) return;
  if (text.startsWith('/')) {
    const command = text.slice(1).split(/[\s@]/)[0].toLowerCase();
    if (command === 'start' || command === 'menu' || command === 'garden' || command === 'flowers') {
      await sendMenu(chatId);
    } else if (command === 'app') {
      await sendApp(chatId);
    } else if (command === 'help') {
      await sendText(chatId, HELP_TEXT, menuKeyboard(isPrivateChat(chatId)));
    } else {
      await sendText(chatId, 'Не знаю такую команду. Набери /help — покажу, что умею.', menuKeyboard(isPrivateChat(chatId)));
    }
    return;
  }
  await sendApp(chatId);
}

async function handleCallback(callback) {
  const message = callback?.message;
  const chatId = message?.chat?.id;
  const messageId = message?.message_id;
  await answerCallback(callback.id, 'Меню обновлено — открой приложение');
  let edited = false;
  if (chatId && messageId && isPrivateChat(chatId)) {
    try {
      await apiCall('editMessageReplyMarkup', {
        chat_id: chatId, message_id: messageId, reply_markup: menuKeyboard(true)
      });
      edited = true;
    } catch (err) {
      console.error('editMessageReplyMarkup:', err.message);
    }
  }
  if (!edited && chatId) await sendApp(chatId);
}

async function handleUpdate(update) {
  if (update.message) await handleMessage(update.message);
  else if (update.callback_query) await handleCallback(update.callback_query);
}

let stopping = false;
let pollAbort = null;

async function pollLoop() {
  while (!stopping) {
    pollAbort = new AbortController();
    const abortTimer = setTimeout(() => pollAbort.abort(), 40000);
    let updates = [];
    try {
      updates = await apiCall('getUpdates', {
        offset: state.offset,
        timeout: 25,
        allowed_updates: ['message', 'callback_query']
      }, { signal: pollAbort.signal });
    } catch (err) {
      clearTimeout(abortTimer);
      if (stopping) break;
      console.error('getUpdates:', err.message);
      await sleep(3000);
      continue;
    }
    clearTimeout(abortTimer);
    if (!updates.length) {
      await sleep(150);
      continue;
    }
    for (const update of updates) {
      state.offset = Math.max(state.offset, update.update_id + 1);
      try {
        await handleUpdate(update);
      } catch (err) {
        console.error('update:', err.message);
      }
      saveState();
    }
  }
}

async function main() {
  if (CHECK_ONLY) {
    await runCheck();
    return;
  }
  if (!TOKEN) {
    console.error('Не найден TELEGRAM_BOT_TOKEN.');
    console.error('1. Создай бота у @BotFather командой /newbot.');
    console.error('2. Скопируй telegram-bot/.env.example в telegram-bot/.env и вставь токен.');
    console.error('3. Запусти: node telegram-bot/bot.mjs');
    process.exit(1);
  }
  if (PUBLIC_BASE && !/^https?:\/\//.test(PUBLIC_BASE)) {
    console.error('PUBLIC_BASE_URL должен начинаться с http:// или https://');
    process.exit(1);
  }
  if (PUBLIC_BASE && !PUBLIC_BASE.startsWith('https://')) {
    console.warn('Внимание: Telegram Mini Apps и кнопки-ссылки лучше работают с https://');
  }
  const me = await apiCall('getMe');
  await apiCall('setMyCommands', { commands: COMMANDS }).catch(err => console.error('setMyCommands:', err.message));
  if (PUBLIC_BASE) {
    await apiCall('setChatMenuButton', {
      menu_button: { type: 'web_app', text: 'Сад', web_app: { url: `${PUBLIC_BASE}/garden/index.html` } }
    }).catch(err => console.error('setChatMenuButton:', err.message));
    console.log('Мини-приложение: ' + PUBLIC_BASE + '/garden/index.html');
  }
  console.log(`Бот @${me.username} запущен. Ожидаю сообщения…`);
  process.on('SIGINT', () => { stopping = true; pollAbort?.abort(); });
  process.on('SIGTERM', () => { stopping = true; pollAbort?.abort(); });
  await pollLoop();
  console.log('Бот остановлен.');
}

main().catch(err => {
  console.error('Ошибка запуска:', err.message);
  process.exit(1);
});
