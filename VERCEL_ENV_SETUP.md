# 🔧 Налаштування змінних середовища на Vercel

## ⚠️ Помилка: "references Secret which does not exist"

Якщо ви бачите помилку:
```
Environment Variable "VITE_API_URL" references Secret "vite_api_url", which does not exist.
```

**Рішення**: Не використовуйте `vercel.json` для змінних середовища. Додайте їх через Vercel Dashboard.

---

## ✅ Правильний спосіб: Додавання/Редагування через Vercel Dashboard

### Крок 1: Відкрийте налаштування проекту

1. Зайдіть на [vercel.com](https://vercel.com)
2. Виберіть ваш проект (Food Share)
3. Перейдіть на вкладку **"Settings"**
4. У лівому меню виберіть **"Environment Variables"**

### Крок 2: Перевірте, чи змінна вже існує

**Якщо бачите помилку: "A variable with the name 'VITE_API_URL' already exists"**

Це означає, що змінна вже створена! Потрібно її **редагувати**, а не створювати нову.

**Що робити:**

1. Прокрутіть сторінку вниз до списку існуючих змінних
2. Знайдіть `VITE_API_URL` в списку
3. Натисніть на іконку **"Edit"** (олівець) або на саму змінну
4. Перевірте значення:
   - ✅ Має бути: `https://ваш-backend.onrender.com/api` (без слешу в кінці!)
   - ❌ Неправильно: `https://ваш-backend.onrender.com/api/` (зі слешем)
5. Якщо неправильно - виправте та натисніть **"Save"**

### Крок 3: Якщо змінної НЕ існує - додайте нову

1. Натисніть **"Add New"** або **"Add Environment Variable"**

2. Заповніть форму:
   - **Key**: `VITE_API_URL`
   - **Value**: `https://ваш-backend.onrender.com/api`
     - ⚠️ **ВАЖЛИВО**: Без слешу `/` в кінці!
     - ✅ Правильно: `https://food-share-backend.onrender.com/api`
     - ❌ Неправильно: `https://food-share-backend.onrender.com/api/`
     - Замініть `ваш-backend.onrender.com` на реальний URL вашого backend з Render

3. Виберіть **Environments** (де застосовувати):
   - ✅ **Production** (обов'язково)
   - ✅ **Preview** (рекомендовано)
   - ✅ **Development** (опціонально)

4. Натисніть **"Save"**

### Крок 3: Перезапустіть деплой

1. Перейдіть на вкладку **"Deployments"**
2. Знайдіть останній деплой
3. Натисніть **"..."** (три крапки) → **"Redeploy"**
4. Або зробіть новий commit і push (Vercel автоматично передеплоїть)

---

## 📝 Приклад правильного значення

```
VITE_API_URL=https://food-share-backend.onrender.com/api
```

**Важливо:**
- ✅ Починається з `https://`
- ✅ Закінчується на `/api` (БЕЗ слешу в кінці!)
- ✅ Без пробілів
- ✅ Без лапок

**Неправильні приклади:**
- ❌ `https://food-share-backend.onrender.com/api/` (зайвий слеш)
- ❌ `https://food-share-backend.onrender.com/api ` (пробіл в кінці)
- ❌ `"https://food-share-backend.onrender.com/api"` (лапки)

---

## 🔍 Як знайти URL вашого Backend

1. Зайдіть на [render.com](https://render.com)
2. Виберіть ваш Backend Web Service
3. Скопіюйте URL зверху (наприклад: `https://food-share-backend.onrender.com`)
4. Додайте `/api` в кінці: `https://food-share-backend.onrender.com/api`

---

## ⚙️ Альтернатива: Через Vercel CLI

Якщо ви використовуєте Vercel CLI:

```bash
# Встановіть Vercel CLI (якщо ще не встановлено)
npm i -g vercel

# Увійдіть
vercel login

# Додайте змінну
vercel env add VITE_API_URL production
# Введіть значення: https://ваш-backend.onrender.com/api
```

---

## 🎯 Перевірка після налаштування

1. Перевірте, що змінна додана:
   - Settings → Environment Variables
   - Має бути видно `VITE_API_URL`

2. Перевірте в коді:
   - Відкрийте Network tab в браузері
   - Перевірте, що API запити йдуть на правильний URL
   - Має бути: `https://ваш-backend.onrender.com/api/...`

3. Перевірте консоль браузера:
   - Відкрийте DevTools (F12)
   - Перевірте, чи немає помилок CORS
   - Перевірте, чи API запити успішні

---

## ❌ Що НЕ робити

1. ❌ Не додавайте змінні в `vercel.json` через `env`
2. ❌ Не використовуйте синтаксис `@secret_name` без створення Secret
3. ❌ Не комітьте `.env` файли з реальними значеннями
4. ❌ Не використовуйте `localhost` для production

---

## 🔄 Оновлення змінної

Якщо потрібно змінити значення:

1. Settings → Environment Variables
2. Прокрутіть вниз до списку змінних
3. Знайдіть `VITE_API_URL` в списку
4. Натисніть **"Edit"** (іконка олівця) або на саму змінну
5. Змініть значення
   - ⚠️ Переконайтеся, що немає зайвого слешу `/` в кінці
6. Натисніть **"Save"**
7. Перезапустіть деплой (Redeploy)

## ⚠️ Типова помилка: Зайвий слеш в URL

**Помилка:**
```
Value: https://food-share-backend.onrender.com/api/
                                                      ↑ зайвий слеш
```

**Правильно:**
```
Value: https://food-share-backend.onrender.com/api
                                                    ↑ без слешу
```

Це може призвести до помилок типу `404 Not Found` при API запитах!

---

## 📚 Додаткова інформація

- [Vercel Environment Variables Documentation](https://vercel.com/docs/concepts/projects/environment-variables)
- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)

---

**Готово!** Після додавання змінної через Dashboard помилка зникне! 🎉

