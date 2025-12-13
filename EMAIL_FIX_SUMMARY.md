# Виправлення email сповіщень

## 🔍 Знайдені проблеми:

1. **SMTP не налаштовано** - SMTP_USER та SMTP_PASS відсутні в .env
2. **SQL запит з динамічними полями** - використовувався небезпечний підхід
3. **Type не передавався** в sendNotification

## ✅ Виправлення:

1. ✅ Виправлено передачу `type` в `sendNotification`
2. ✅ Виправлено SQL запит - тепер використовуються статичні поля
3. ✅ Покращено діагностику email сервісу
4. ✅ Створено тестовий скрипт `test-email.js`

## 🔧 Налаштування:

### 1. Додайте в `backend/.env`:

```env
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
FRONTEND_URL=http://localhost:5173
```

### 2. Для Gmail:

1. Увійдіть в Google Account
2. Security → 2-Step Verification → App passwords
3. Створіть новий пароль для "Mail"
4. Використайте цей пароль як `SMTP_PASS`

### 3. Тестування:

```bash
cd backend
node test-email.js
```

## 📊 Логування:

Backend тепер виводить:
- `✅ Email service ready and verified` - якщо все налаштовано
- `⚠️ Email service not configured` - якщо SMTP не налаштовано
- `📧 Email sent: [messageId]` - при успішній відправці
- `❌ Email error: [error]` - при помилці

## ⚠️ Важливо:

- Email сповіщення працюватимуть тільки після налаштування SMTP
- Перевірте логи backend сервера при запуску
- Використайте `test-email.js` для перевірки налаштувань

