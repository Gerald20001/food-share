# 📁 Структура репозиторію Food Share

## 🎯 Це один репозиторій (монорепозиторій)

Ваш проект має таку структуру:

```
food-share/                    ← КОРІНЬ РЕПОЗИТОРІЮ (GitHub)
│
├── backend/                   ← BACKEND (Express.js + PostgreSQL)
│   ├── config/
│   ├── database/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── uploads/
│   ├── package.json
│   └── server.js
│
├── src/                       ← FRONTEND (Vue.js)
│   ├── components/
│   ├── views/
│   ├── stores/
│   ├── services/
│   └── ...
│
├── public/                    ← Статичні файли frontend
├── package.json               ← Frontend залежності
├── vite.config.js
└── index.html
```

---

## 🚀 Що куди заливати при деплої

### Варіант 1: Render (Backend) + Vercel (Frontend) ⭐

#### Backend на Render:
- **Репозиторій**: Один і той самий GitHub репозиторій
- **Root Directory**: `backend` ← ВКАЖІТЬ ЦЕ!
- **Build Command**: `npm install`
- **Start Command**: `npm start`

#### Frontend на Vercel:
- **Репозиторій**: Той самий GitHub репозиторій
- **Root Directory**: `.` (корінь) ← ЗАЛИШТЕ ПО ЗАМОВЧУВАННЮ!
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

---

### Варіант 2: Railway (Обидва)

#### Backend на Railway:
- **Репозиторій**: Один і той самий
- **Root Directory**: `backend` ← ВКАЖІТЬ!
- Railway автоматично визначить Node.js

#### Frontend на Railway:
- **Репозиторій**: Той самий
- **Root Directory**: `.` (корінь) ← ВКАЖІТЬ!
- **Build Command**: `npm run build`
- **Start Command**: `npx serve -s dist -l 3000`

---

## 📋 Покрокова інструкція

### 1. Створіть GitHub репозиторій

```bash
# В корені проекту (food-share/)
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/ваш-username/food-share.git
git push -u origin main
```

### 2. Деплой Backend

**На Render:**
1. New + → Web Service
2. Підключіть репозиторій
3. ⚠️ **Root Directory**: `backend` ← ВАЖЛИВО!
4. Build: `npm install`
5. Start: `npm start`

**На Railway:**
1. New Project → Deploy from GitHub
2. ⚠️ **Root Directory**: `backend` ← ВАЖЛИВО!
3. Railway автоматично визначить налаштування

### 3. Деплой Frontend

**На Vercel:**
1. Add New Project
2. Імпортуйте репозиторій
3. ✅ **Root Directory**: `.` (залиште порожнім або поставте `.`)
4. Framework: Vite (автоматично)
5. Build: `npm run build` (автоматично)

**На Railway:**
1. New → GitHub Repo
2. ⚠️ **Root Directory**: `.` ← ВКАЖІТЬ!
3. Build: `npm run build`
4. Start: `npx serve -s dist -l 3000`

---

## ⚠️ Важливі моменти

### Root Directory - це ключове!

- **Backend**: Завжди `backend/`
- **Frontend**: Завжди `.` (корінь) або порожнє

### Змінні середовища

**Backend (.env):**
```
DB_HOST=...
DB_PASSWORD=...
JWT_SECRET=...
FRONTEND_URL=https://ваш-frontend.vercel.app
```

**Frontend (.env):**
```
VITE_API_URL=https://ваш-backend.onrender.com/api
```

---

## 🔍 Перевірка структури

Якщо ви не впевнені, де що знаходиться:

```bash
# Backend файли
ls backend/package.json    # Має існувати
ls backend/server.js       # Має існувати

# Frontend файли
ls package.json            # Має існувати в корені
ls src/main.js             # Має існувати
ls vite.config.js          # Має існувати в корені
```

---

## ❓ FAQ

**Q: Чи потрібні два репозиторії?**  
A: Ні! Один репозиторій, але різні Root Directory при деплої.

**Q: Чому Root Directory важливий?**  
A: Платформи мають знати, де знаходиться `package.json` для кожної частини.

**Q: Можна розділити на два репозиторії?**  
A: Можна, але це складніше. Монорепо простіше для початку.

---

**Готово!** Тепер ви знаєте, що куди заливати! 🚀

