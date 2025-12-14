# ⚡ ШВИДКЕ ВИПРАВЛЕННЯ ЗАРАЗ

## Проблема на скріншоті:

1. ❌ В полі "Commit or Branch Reference" вставлено URL: `https://github.com/Gerald20001/food-share`
2. ❌ Помилка: "Environment Variable references Secret which does not exist"

---

## ✅ РІШЕННЯ (3 кроки):

### Крок 1: Видаліть стару змінну середовища

1. На Vercel: **Settings** → **Environment Variables**
2. Прокрутіть вниз до списку змінних
3. Знайдіть `VITE_API_URL` (якщо вона є)
4. Натисніть **"Delete"** (іконка кошика) або **"Edit"** → видаліть
5. Підтвердіть видалення

### Крок 2: Додайте змінну правильно

1. **Settings** → **Environment Variables** → **"Add New"**
2. Заповніть:
   - **Key**: `VITE_API_URL`
   - **Value**: `https://food-share-backend-denn.onrender.com/api`
     - ⚠️ БЕЗ слешу `/` в кінці!
   - **Environments**: 
     - ✅ Production
     - ✅ Preview  
     - ✅ Development
3. Натисніть **"Save"**

### Крок 3: Створіть деплой правильно

1. Закрийте модальне вікно "Create Deployment" (якщо відкрите)
2. **Deployments** → **"Create Deployment"**
3. В полі **"Commit or Branch Reference"** введіть:
   ```
   main
   ```
   **НЕ вставляйте URL репозиторію!**
4. Натисніть **"Create Deployment"**

---

## ⚠️ ВАЖЛИВО:

**Поле "Commit or Branch Reference" має містити:**
- ✅ `main` (назва гілки)
- ✅ `master` (якщо ваша гілка називається так)
- ✅ `a1b2c3d` (конкретний commit hash)

**НЕ вставляйте:**
- ❌ `https://github.com/Gerald20001/food-share` (URL репозиторію)
- ❌ `Gerald20001/food-share` (назва репозиторію)

---

## 🎯 Після цих кроків:

1. ✅ Помилка про Secret зникне
2. ✅ Деплой створиться успішно
3. ✅ Зачекайте 2-3 хвилини на завершення

---

**Готово!** Спробуйте зараз! 🚀

