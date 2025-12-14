# ⚡ Швидкий деплой за 5 хвилин

## ⚠️ ВАЖЛИВО: Структура репозиторію

**Це один репозиторій (монорепозиторій):**
- `backend/` - Backend код (Express.js)
- `src/` - Frontend код (Vue.js)
- Корінь - Frontend конфігурація

**При деплої вказуйте різні Root Directory!**

---

## Найпростіший спосіб: Render + Vercel

### 1. Підготуйте репозиторій (2 хв)

```bash
# В корені проекту (там де package.json і backend/)
git init
git add .
git commit -m "Ready for deployment"
git remote add origin https://github.com/ваш-username/food-share.git
git push -u origin main
```

### 2. Деплой Backend на Render (2 хв)

1. Зайдіть на [render.com](https://render.com) → Sign Up (через GitHub)
2. **New +** → **Web Service**
3. Підключіть GitHub репозиторій (той самий!)
4. Налаштування:
   - **Name**: `food-share-backend`
   - ⚠️ **Root Directory**: `backend` ← ВКАЖІТЬ ЦЕ!
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. **New +** → **PostgreSQL** → Створіть базу даних
   - Детальна інструкція: дивіться `RENDER_DATABASE_SETUP.md`
   - Назва: `food-share-db`
   - Plan: Free
   - Після створення скопіюйте дані підключення
6. В Web Service додайте змінні:
   ```
   NODE_ENV=production
   PORT=10000
   FRONTEND_URL=https://ваш-сайт.vercel.app
   JWT_SECRET=будь-який-довгий-випадковий-рядок-мінімум-32-символи
   ```
7. Підключіть PostgreSQL (Render автоматично додасть DB_* змінні)
8. Натисніть **Create Web Service**

### 3. Деплой Frontend на Vercel (1 хв)

1. Зайдіть на [vercel.com](https://vercel.com) → Sign Up (через GitHub)
2. **Add New Project**
3. Імпортуйте репозиторій (той самий!)
4. Налаштування:
   - **Framework**: Vite (визначиться автоматично)
   - ⚠️ **Root Directory**: `.` (корінь) або залиште порожнім
   - **Build Command**: `npm run build` (автоматично)
   - **Output Directory**: `dist` (автоматично)
5. Натисніть **"Deploy"** (перший деплой запуститься автоматично)
6. Після завершення деплою додайте змінну середовища:
   - Settings → Environment Variables → Add New
   - **Key**: `VITE_API_URL`
   - **Value**: `https://ваш-backend.onrender.com/api` (без слешу в кінці!)
   - Виберіть: Production, Preview, Development
   - Натисніть Save
   - 📖 Детальна інструкція: `VERCEL_ENV_SETUP.md`
   (URL backend ви побачите після деплою на Render)
7. Перезапустіть деплой:
   - Deployments → останній деплой → "..." → "Redeploy"
   - 📖 Якщо деплою немає: `VERCEL_DEPLOY_GUIDE.md`

### 4. Оновіть CORS (30 сек)

1. В Render → ваш backend → Environment
2. Оновіть `FRONTEND_URL` на URL з Vercel
3. Render автоматично перезапустить сервіс

### 5. Ініціалізуйте базу даних (2 хв)

1. Render → Database → Connect
2. Виконайте SQL з `backend/database/`:
   - `init.sql` (якщо є)
   - `add_badges_and_ratings.sql`
   - Інші міграції

### ✅ Готово!

Ваш сайт доступний за адресою з Vercel!

---

## Альтернатива: Railway (ще простіше)

### Backend на Railway:

1. [railway.app](https://railway.app) → Sign Up
2. **New Project** → **Deploy from GitHub**
3. Виберіть репозиторій
4. ⚠️ **Root Directory**: `backend` ← ВКАЖІТЬ!
5. Railway автоматично:
   - Знайде `backend/package.json`
   - Визначить Node.js
   - Запустить `npm start`
6. Додайте PostgreSQL: **New** → **Database** → **PostgreSQL**
7. Додайте змінні середовища (як у Render)

### Frontend на Railway:

1. В тому ж проекті: **New** → **GitHub Repo**
2. Виберіть той самий репозиторій
3. ⚠️ **Root Directory**: `.` (корінь) ← ВКАЖІТЬ!
4. **Build Command**: `npm run build`
5. **Start Command**: `npx serve -s dist -l 3000`
6. Додайте змінну: `VITE_API_URL=https://ваш-backend.railway.app/api`

---

## Важливо!

- ⚠️ Render Free tier "засинає" після 15 хв неактивності (перший запит може бути повільним)
- ✅ Vercel завжди активний
- 💾 Для файлів використайте Cloudinary (безкоштовно) або Supabase Storage

---

## Після деплою перевірте:

- [ ] Frontend відкривається
- [ ] API працює (https://ваш-backend.onrender.com/api/health)
- [ ] Реєстрація працює
- [ ] Логін працює
- [ ] Завантаження зображень працює

---

**Проблеми?** Дивіться повну інструкцію в `DEPLOYMENT.md`

