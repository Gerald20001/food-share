# Вирішення проблем з SMTP

## Проблема: ETIMEDOUT при підключенні до Gmail

### Можливі причини:

1. **Файрвол блокує порт 587**
2. **Провайдер блокує SMTP порти**
3. **Неправильні налаштування TLS/SSL**
4. **Потрібен інший порт (465)**

## 🔧 Рішення:

### Варіант 1: Використати порт 465 (SSL)

Змініть в `backend/.env`:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
```

### Варіант 2: Перевірте файрвол

Дозвольте вихідні з'єднання на порти:
- 587 (STARTTLS)
- 465 (SSL)

### Варіант 3: Використати альтернативний SMTP

#### Mailtrap (для тестування):
```env
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your-mailtrap-user
SMTP_PASS=your-mailtrap-pass
SMTP_SECURE=false
```

#### SendGrid:
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your-sendgrid-api-key
SMTP_SECURE=false
```

#### Mailgun:
```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=your-mailgun-user
SMTP_PASS=your-mailgun-pass
SMTP_SECURE=false
```

### Варіант 4: Налаштувати Gmail OAuth2

Для продакшн використання краще використати OAuth2 замість App Password.

## 🧪 Тестування:

1. **Спробуйте порт 465:**
   ```bash
   cd backend
   # Змініть SMTP_PORT=465 в .env
   node test-email.js
   ```

2. **Спробуйте альтернативні налаштування:**
   ```bash
   node test-email-alternative.js
   ```

3. **Перевірте підключення вручну:**
   ```bash
   telnet smtp.gmail.com 587
   # або
   telnet smtp.gmail.com 465
   ```

## ⚠️ Важливо для Gmail:

1. **App Password** - обов'язково використовуйте App Password, не звичайний пароль
2. **2-Step Verification** - має бути увімкнено
3. **Less secure apps** - вже не підтримується Gmail

## 🔍 Діагностика:

Якщо все ще не працює:
1. Перевірте чи працює інтернет
2. Спробуйте з іншої мережі (можливо провайдер блокує)
3. Використайте VPN
4. Спробуйте альтернативний SMTP сервіс

