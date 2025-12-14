# 🔧 Виправлення помилки: "references Secret which does not exist"

## ⚠️ Помилка, яку ви бачите:

```
Environment Variable "VITE_API_URL" references Secret "vite_api_url", which does not exist.
```

Це означає, що Vercel все ще намагається використати Secret з `vercel.json`.

---

## ✅ Рішення 1: Видалити vercel.json (найпростіше)

### Крок 1: Видаліть файл з проекту

1. Відкрийте ваш проект локально
2. Знайдіть файл `vercel.json` в корені проекту
3. Видаліть його або перейменуйте на `vercel.json.backup`

**Або через Git:**
```bash
git rm vercel.json
git commit -m "Remove vercel.json to fix secret error"
git push
```

### Крок 2: Перевірте, чи файл видалений

Переконайтеся, що `vercel.json` більше немає в репозиторії.

### Крок 3: Видаліть стару змінну середовища (якщо вона є)

1. На Vercel: **Settings** → **Environment Variables**
2. Прокрутіть вниз до списку змінних
3. Знайдіть `VITE_API_URL` (якщо вона є)
4. Натисніть **"Delete"** (іконка кошика)
5. Підтвердіть видалення

### Крок 4: Додайте змінну правильно

1. **Settings** → **Environment Variables** → **"Add New"**
2. Заповніть:
   - **Key**: `VITE_API_URL`
   - **Value**: `https://food-share-backend-denn.onrender.com/api`
     - ⚠️ БЕЗ слешу в кінці!
   - **Environments**: Production, Preview, Development
3. Натисніть **"Save"**

### Крок 5: Створіть деплой знову

1. **Deployments** → **"Create Deployment"**
2. В полі **"Commit or Branch Reference"** введіть:
   - `main` (або `master`)
   - АБО конкретний commit hash
   - НЕ вставляйте URL репозиторію!
3. Натисніть **"Create Deployment"**

---

## ✅ Рішення 2: Виправити vercel.json (якщо потрібен файл)

Якщо ви хочете залишити `vercel.json` для інших налаштувань:

### Крок 1: Відкрийте vercel.json

Переконайтеся, що в ньому НЕМАЄ секції `env` з посиланням на Secret:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

**НЕ додавайте:**
```json
{
  "env": {
    "VITE_API_URL": "@vite_api_url"  // ❌ ЦЕ ВИДАЛИТИ!
  }
}
```

### Крок 2: Збережіть та закомітьте

```bash
git add vercel.json
git commit -m "Fix vercel.json - remove secret reference"
git push
```

### Крок 3: Додайте змінну через Dashboard

Як у Рішенні 1, Крок 4.

---

## ✅ Рішення 3: Очистити кеш Vercel

Іноді Vercel кешує стару конфігурацію:

1. **Settings** → **General**
2. Прокрутіть вниз до **"Danger Zone"**
3. Натисніть **"Clear Build Cache"** (якщо є)
4. Або видаліть проект і створіть заново (якщо нічого не допомагає)

---

## 🎯 Швидке рішення (покроково):

1. **Видаліть `vercel.json`** з проекту
2. **Закомітьте зміни:**
   ```bash
   git rm vercel.json
   git commit -m "Remove vercel.json"
   git push
   ```
3. **На Vercel:**
   - Settings → Environment Variables
   - Видаліть стару `VITE_API_URL` (якщо є)
   - Додайте нову: Key: `VITE_API_URL`, Value: `https://food-share-backend-denn.onrender.com/api`
4. **Створіть деплой:**
   - Deployments → Create Deployment
   - Введіть: `main` (НЕ URL!)
   - Create Deployment

---

## ⚠️ Важливо про поле "Commit or Branch Reference":

**НЕ вставляйте URL репозиторію!**

❌ Неправильно:
```
https://github.com/Gerald20001/food-share
```

✅ Правильно:
```
main
```
або
```
master
```
або конкретний commit hash (наприклад: `a1b2c3d`)

---

## 🔍 Перевірка після виправлення:

1. ✅ `vercel.json` видалений або виправлений
2. ✅ Стара змінна `VITE_API_URL` видалена
3. ✅ Нова змінна `VITE_API_URL` додана через Dashboard
4. ✅ В полі "Commit or Branch Reference" введено `main` (не URL)
5. ✅ Деплой створюється без помилок

---

**Після цих кроків помилка має зникнути!** 🎉

Якщо все ще не працює, надішліть скріншот:
- Вміст `vercel.json` (якщо він є)
- Список Environment Variables
- Помилку при створенні деплою

