# Лабораторна робота №6 — вебсервер на Node.js

Варіант 20: фреймворк **Fastify**, додаткове поле форми **`topic`** (обов'язкове, три дозволені значення).

## Запуск

```bash
cd lab6-server
npm install
npm start
```

Відкрити http://localhost:3000. Адресу для телефона в тій самій Wi-Fi мережі сервер виводить у терміналі. Зупинити: `Ctrl+C`.

## Що де лежить

| Файл | Призначення |
| --- | --- |
| `server.js` | увесь бекенд: роздача сайту, валідація, збереження |
| `public/` | сайт із попередніх робіт; усе звідси доступне браузеру |
| `public/script.js`, розділ 5 | надсилання форми через `fetch` |
| `data/feedback.jsonl` | звернення; створюється автоматично, у git не потрапляє |

## Що відбувається після натискання «Надіслати»

1. `script.js` скасовує звичайне надсилання форми (`preventDefault`) і робить `POST /api/contact` з JSON.
2. Fastify читає JSON (не більше 10 КБ) і викликає обробник маршруту в `server.js`.
3. `validateFeedback()` перевіряє поля. Якщо є помилка, сервер відповідає `400` і нічого не записує.
4. Якщо все гаразд, сервер додає власні `id` та `createdAt` і дописує один рядок у `data/feedback.jsonl`.
5. Браузер отримує `201`, показує повідомлення й очищує форму.

## Перевірка з термінала (Git Bash)

```bash
# 201 — запис додано
curl -i -X POST http://localhost:3000/api/contact -H 'Content-Type: application/json' \
  -d '{"name":"Test User","email":"test@example.com","subject":"Lab 6","topic":"question","message":"Local persistence test"}'

# 400 — недозволене значення topic
curl -i -X POST http://localhost:3000/api/contact -H 'Content-Type: application/json' \
  -d '{"name":"Test User","email":"test@example.com","subject":"Lab 6","topic":"spam","message":"Test"}'

# 404 — файл звернень недоступний через браузер
curl -i http://localhost:3000/data/feedback.jsonl
```
