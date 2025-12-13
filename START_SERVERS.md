# Інструкція для запуску серверів

## ✅ Налаштування виконано:

1. ✅ База даних налаштована
2. ✅ VAPID keys згенеровані та додані в `.env`
3. ✅ Міграції для сповіщень та адмін-панелі виконані
4. ✅ Залежності встановлені

## 🚀 Запуск серверів:

### Варіант 1: Окремі термінали

**Backend:**
```bash
cd backend
npm run dev
```

**Frontend:**
```bash
npm run dev
```

### Варіант 2: Через PowerShell (Windows)

**Backend:**
```powershell
cd backend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev"
```

**Frontend:**
```powershell
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev"
```

## 📍 Адреси:

- **Backend API:** http://localhost:3000
- **Frontend:** http://localhost:5173
- **API Health Check:** http://localhost:3000/api/health

## ⚙️ Налаштування .env (backend/.env):

```env
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=foodshare
DB_USER=postgres
DB_PASSWORD=1111
JWT_SECRET=food-share-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# Push Notifications (вже налаштовано)
VAPID_PUBLIC_KEY=BB03w-NF7Vsc_iqVeCQrPTMmae84X-214jGPr8XoCqE0WWrmlWLdP5Cb--invpI-9bhOuI0yhhBsC5bKcfoSjHo
VAPID_PRIVATE_KEY=JY54e4XnGtWl8MmC29fwaq4GpVzSEPUfywpl5xQcmO8

# Email Notifications (опціонально - додайте свої дані)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## 🔐 Створення адміністратора:

Після реєстрації користувача, виконайте в базі даних:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```

## ✅ Перевірка:

1. Backend повинен вивести: `🚀 Server running on http://localhost:3000`
2. Frontend повинен відкритися на http://localhost:5173
3. Перевірте API: http://localhost:3000/api/health

## 📝 Примітки:

- Email сповіщення працюватимуть тільки після налаштування SMTP_USER та SMTP_PASS
- Push сповіщення готові до використання (VAPID keys налаштовані)
- Адмін-панель доступна за адресою `/admin` (тільки для користувачів з ролью `admin`)

