// ЛР №6 «Вебсервер на Node.js» — варіант 20: фреймворк Fastify, додаткове поле topic
import { randomUUID } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';

const HOST = '0.0.0.0'; // приймати з'єднання і з localhost, і з локальної мережі
const PORT = 3000;

// Абсолютні шляхи від каталогу проєкту. data/ лежить поза public/
const PUBLIC_DIR = path.join(import.meta.dirname, 'public');
const DATA_DIR = path.join(import.meta.dirname, 'data');
const FEEDBACK_FILE = path.join(DATA_DIR, 'feedback.jsonl');

// Варіант 20: дозволені значення topic — ті самі, що у <select name="topic">
const TOPICS = ['job', 'project', 'question'];

// Обов'язкові текстові поля та їхня максимальна довжина
const MAX_LENGTH = { name: 100, email: 254, subject: 150, message: 2000 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------- Валідація: повертає текст помилки або null ---------- */
function validateFeedback(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return 'Тіло запиту має бути JSON-об\'єктом.';
  }
  for (const [field, max] of Object.entries(MAX_LENGTH)) {
    const value = body[field];
    if (typeof value !== 'string') return `Поле ${field} має бути рядком.`;
    if (value.trim() === '') return `Поле ${field} не може бути порожнім.`;
    if (value.trim().length > max) return `Поле ${field} задовге: максимум ${max} символів.`;
  }
  if (!EMAIL_PATTERN.test(body.email.trim())) return 'Вкажіть коректну email-адресу.';
  if (!TOPICS.includes(body.topic)) {
    return `Поле topic має бути одним зі значень: ${TOPICS.join(', ')}.`;
  }
  return null;
}

/* ---------- Сервер ---------- */
const app = Fastify({
  bodyLimit: 10 * 1024, // тіло запиту — не більше 10 КБ
  logger: { level: 'error' },
});

// Роздача статичного сайту з public/
app.register(fastifyStatic, { root: PUBLIC_DIR });

// Прийом звернення з форми
app.post('/api/contact', async (request, reply) => {
  const error = validateFeedback(request.body);
  if (error) return reply.code(400).send({ ok: false, error });

  const { name, email, subject, topic, message } = request.body;
  const record = {
    id: randomUUID(),                    // id і createdAt створює лише сервер
    createdAt: new Date().toISOString(),
    name: name.trim(),
    email: email.trim(),
    subject: subject.trim(),
    topic,
    message: message.trim(),
  };

  await mkdir(DATA_DIR, { recursive: true });
  await appendFile(FEEDBACK_FILE, JSON.stringify(record) + '\n', 'utf8');

  return reply.code(201).send({ ok: true, message: 'Звернення збережено.', id: record.id });
});

app.setNotFoundHandler((request, reply) => {
  reply.code(404).send({ ok: false, error: 'Не знайдено.' });
});

// Сюди потрапляють помилки читання тіла (4xx) та неочікувані збої (500)
app.setErrorHandler((error, request, reply) => {
  const status = error.statusCode ?? 500;
  if (status >= 500) {
    request.log.error(error); // подробиці — лише в журнал сервера
    return reply.code(500).send({ ok: false, error: 'Внутрішня помилка сервера.' });
  }
  const messages = {
    413: 'Запит завеликий: максимум 10 КБ.',
    415: 'Потрібен заголовок Content-Type: application/json.',
  };
  return reply.code(status).send({ ok: false, error: messages[status] ?? 'Некоректний JSON у тілі запиту.' });
});

/* ---------- Запуск ---------- */
try {
  await app.listen({ host: HOST, port: PORT });
} catch (error) {
  console.error(`Не вдалося запустити сервер: ${error.message}`);
  process.exit(1);
}

console.log('ЛР №6, варіант 20 (Fastify). Сервер запущено:');
console.log(`  на цьому комп'ютері: http://localhost:${PORT}`);
for (const address of Object.values(networkInterfaces()).flat()) {
  if (address.family === 'IPv4' && !address.internal) {
    console.log(`  у локальній мережі:  http://${address.address}:${PORT}`);
  }
}
console.log('Зупинити: Ctrl+C');
