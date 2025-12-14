# 🚀 Інструкція з деплою Food Share

## ⚠️ ВАЖЛИВО: Структура репозиторію

**Це один репозиторій (монорепозиторій):**
```
food-share/
├── backend/          ← Backend (Express.js)
├── src/              ← Frontend (Vue.js)
└── package.json      ← Frontend залежності
```

**При деплої вказуйте різні Root Directory:**
- **Backend**: `backend/`
- **Frontend**: `.` (корінь)

Детальніше: дивіться `REPOSITORY_STRUCTURE.md`

---

## Варіант 1: Render (Backend + PostgreSQL) + Vercel (Frontend) ⭐ РЕКОМЕНДОВАНО

### Крок 1: Підготовка GitHub репозиторію

1. Створіть репозиторій на GitHub
2. Завантажте код (в корені проекту):
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/ваш-username/ваш-репозиторій.git
git push -u origin main
```

### Крок 2: Деплой Backend на Render

1. Зайдіть на [render.com](https://render.com) та зареєструйтеся (GitHub Student Pack дає безкоштовний tier)
2. Натисніть **"New +"** → **"Web Service"**
3. Підключіть ваш GitHub репозиторій (той самий!)
4. Налаштування:
   - **Name**: `food-share-backend`
   - ⚠️ **Root Directory**: `backend` ← ВКАЖІТЬ ЦЕ!
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free

5. Додайте змінні середовища (Environment Variables):
   ```
   NODE_ENV=production
   PORT=10000
   FRONTEND_URL=https://ваш-frontend.vercel.app
   
   DB_HOST=ваш-postgres-host.render.com
   DB_PORT=5432
   DB_NAME=ваш-db-name
   DB_USER=ваш-db-user
   DB_PASSWORD=ваш-db-password
   
   JWT_SECRET=ваш-супер-секретний-ключ-мінімум-32-символи
   
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=ваш-email@gmail.com
   EMAIL_PASS=ваш-app-password
   ```

6. Створіть PostgreSQL базу даних:
   - **"New +"** → **"PostgreSQL"**
   - **Name**: `food-share-db`
   - **Plan**: Free
   - Скопіюйте дані підключення та додайте їх у змінні середовища backend
   - 📖 **Детальна інструкція**: дивіться `RENDER_DATABASE_SETUP.md`

7. Після деплою скопіюйте URL вашого backend (наприклад: `https://food-share-backend.onrender.com`)

### Крок 3: Деплой Frontend на Vercel

1. Зайдіть на [vercel.com](https://vercel.com) та зареєструйтеся через GitHub
2. Натисніть **"Add New Project"**
3. Імпортуйте ваш GitHub репозиторій (той самий!)
4. Налаштування:
   - **Framework Preset**: Vite (визначиться автоматично)
   - ⚠️ **Root Directory**: `.` (корінь) або залиште порожнім
   - **Build Command**: `npm run build` (автоматично)
   - **Output Directory**: `dist` (автоматично)

5. Додайте змінну середовища:
   - Перейдіть: **Settings** → **Environment Variables**
   - Натисніть **"Add New"**
   - **Key**: `VITE_API_URL`
   - **Value**: `https://ваш-backend.onrender.com/api`
   - Виберіть Environments: Production, Preview
   - Натисніть **"Save"**
   - 📖 Детальна інструкція: `VERCEL_ENV_SETUP.md`

6. Натисніть **"Deploy"**

7. Після деплою оновіть `FRONTEND_URL` в Render на URL вашого Vercel сайту

### Крок 4: Ініціалізація бази даних

1. Підключіться до PostgreSQL через Render Dashboard → Database → Connect
2. Або використайте pgAdmin / DBeaver з даними підключення
3. Виконайте SQL скрипти з `backend/database/`:
   - Створіть таблиці
   - Додайте початкові дані

---

## Варіант 2: Railway (Все в одному) 🚂

Railway дає $5 безкоштовно щомісяця з GitHub Student Pack.

### Backend на Railway:

1. Зайдіть на [railway.app](https://railway.app) та зареєструйтеся
2. **"New Project"** → **"Deploy from GitHub repo"**
3. Виберіть репозиторій
4. Додайте PostgreSQL:
   - **"New"** → **"Database"** → **"PostgreSQL"**
5. Налаштуйте змінні середовища (як у Render)
6. Root Directory: `backend`
7. Start Command: `npm start`

### Frontend на Railway:

1. **"New"** → **"GitHub Repo"** (той самий репозиторій)
2. Root Directory: `.`
3. Build Command: `npm run build`
4. Start Command: `npx serve -s dist -l 3000`
5. Додайте змінну: `VITE_API_URL=https://ваш-backend.railway.app/api`

---

## Варіант 3: Supabase (PostgreSQL) + Render/Vercel

Supabase дає безкоштовний tier з GitHub Student Pack.

1. Створіть проект на [supabase.com](https://supabase.com)
2. Отримайте дані підключення до PostgreSQL
3. Використайте їх у Render/Railway для backend
4. Frontend деплойте на Vercel

---

## Важливі моменти:

### 1. Файли для завантаження (uploads)

Render не зберігає файли постійно. Використайте:
- **Cloudinary** (безкоштовний tier) для зображень
- **AWS S3** (з GitHub Student Pack)
- **Supabase Storage** (безкоштовний tier)

### 2. Email налаштування

Для Gmail потрібен App Password:
1. Google Account → Security → 2-Step Verification
2. App Passwords → Generate
3. Використайте цей пароль в `EMAIL_PASS`

### 3. CORS налаштування

Переконайтеся, що `FRONTEND_URL` в backend точно відповідає URL вашого frontend.

### 4. HTTPS

Всі сервіси автоматично надають HTTPS сертифікати.

---

## Перевірка після деплою:

1. ✅ Frontend відкривається
2. ✅ API запити працюють (перевірте Network tab)
3. ✅ Реєстрація/логін працює
4. ✅ Завантаження зображень працює
5. ✅ База даних підключена

---

## Troubleshooting:

### Backend не запускається:
- Перевірте логи в Render/Railway
- Переконайтеся, що `PORT` змінна встановлена
- Перевірте підключення до бази даних

### Frontend не підключається до API:
- Перевірте `VITE_API_URL` в Vercel
- Перевірте CORS налаштування в backend
- Перевірте `FRONTEND_URL` в backend

### Помилки з базою даних:
- Перевірте змінні середовища
- Переконайтеся, що таблиці створені
- Перевірте підключення через pgAdmin

---

## Безкоштовні ресурси з GitHub Student Pack:

- **Render**: Безкоштовний tier (може "засинати" після 15 хв неактивності)
- **Railway**: $5/місяць безкоштовно
- **Vercel**: Безкоштовний tier (необмежений)
- **Supabase**: Безкоштовний tier
- **AWS**: $100 кредитів
- **DigitalOcean**: $200 кредитів
- **Azure**: $100 кредитів

---

**Рекомендація**: Почніть з Render + Vercel - це найпростіший варіант для початку! 🚀

