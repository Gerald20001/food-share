# Налаштування системи сповіщень

## Backend налаштування

### 1. Email сповіщення (Nodemailer)

Додайте в `backend/.env`:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

Для Gmail потрібно створити App Password:
1. Увійдіть в Google Account
2. Security → 2-Step Verification → App passwords
3. Створіть новий пароль для "Mail"

### 2. Push сповіщення (Web Push)

Генеруйте VAPID keys:
```bash
cd backend
npx web-push generate-vapid-keys
```

Додайте в `backend/.env`:
```env
VAPID_PUBLIC_KEY=your-public-key
VAPID_PRIVATE_KEY=your-private-key
```

### 3. Запустіть міграцію бази даних

```bash
cd backend
node database/add_notifications_and_admin.js
```

### 4. Встановіть залежності

```bash
cd backend
npm install
```

## Frontend налаштування

### Service Worker для Push сповіщень

Створіть `public/sw.js`:
```javascript
self.addEventListener('push', function(event) {
  const data = event.data.json()
  const options = {
    body: data.body,
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
    data: data.data
  }
  
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  )
})

self.addEventListener('notificationclick', function(event) {
  event.notification.close()
  event.waitUntil(
    clients.openWindow(event.notification.data.url || '/')
  )
})
```

Зареєструйте Service Worker в `src/main.js`:
```javascript
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
}
```

## Створення адміністратора

В базі даних виконайте:
```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

Або створіть нового адміністратора через реєстрацію та змініть роль вручну.

