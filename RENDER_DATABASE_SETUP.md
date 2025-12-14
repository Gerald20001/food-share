# 🗄️ Детальна інструкція: Додавання PostgreSQL на Render.com

## Крок 1: Створення бази даних

### 1.1. Увійдіть на Render Dashboard

1. Зайдіть на [render.com](https://render.com)
2. Увійдіть у свій акаунт (через GitHub)

### 1.2. Створіть нову базу даних

1. На головній сторінці Render Dashboard натисніть **"New +"** (верхній правий кут)
2. У випадаючому меню виберіть **"PostgreSQL"**

   ```
   New +
   ├── Web Service
   ├── Background Worker
   ├── Static Site
   ├── PostgreSQL  ← ВИБЕРІТЬ ЦЕ
   ├── Redis
   └── ...
   ```

### 1.3. Налаштування бази даних

Заповніть форму:

**Name:**
- Введіть назву: `food-share-db` (або будь-яку іншу)
- Це внутрішня назва для вас, може бути будь-якою

**Database:**
- Залиште за замовчуванням або змініть на: `foodshare`
- Це назва бази даних всередині PostgreSQL

**User:**
- Залиште за замовчуванням (Render автоматично створить)
- Або введіть: `foodshare_user`

**Region:**
- Виберіть найближчий регіон (наприклад: `Frankfurt (EU)` або `Oregon (US West)`)

**PostgreSQL Version:**
- Залиште останню версію (зазвичай 15 або 16)

**Plan:**
- Виберіть **"Free"** (безкоштовний tier)
  - ⚠️ Free tier має обмеження: база "засинає" після 90 днів неактивності
  - Для production краще використати Starter ($7/місяць)

**Databases:**
- Залиште `1` (одна база даних)

### 1.4. Створіть базу даних

1. Натисніть **"Create Database"**
2. Зачекайте 1-2 хвилини, поки Render створить базу даних
3. Після створення ви побачите статус **"Available"** (зелений індикатор)

---

## Крок 2: Отримання даних підключення

### 2.1. Відкрийте налаштування бази даних

1. Натисніть на назву вашої бази даних (`food-share-db`)
2. Відкриється сторінка з деталями

### 2.2. Знайдіть секцію "Connections"

На сторінці бази даних ви побачите секцію **"Connections"** з такими даними:

```
Internal Database URL:
postgresql://foodshare_user:password123@dpg-xxxxx-a.frankfurt-postgres.render.com/foodshare

External Connection:
Host: dpg-xxxxx-a.frankfurt-postgres.render.com
Port: 5432
Database: foodshare
User: foodshare_user
Password: [Show] ← Натисніть, щоб побачити пароль
```

### 2.3. Скопіюйте дані підключення

**Варіант 1: Internal Database URL (рекомендовано)**
- Скопіюйте весь рядок `postgresql://...`
- Це найпростіший спосіб для Render сервісів

**Варіант 2: Окремі параметри**
- Скопіюйте кожне значення окремо:
  - **Host**: `dpg-xxxxx-a.frankfurt-postgres.render.com`
  - **Port**: `5432`
  - **Database**: `foodshare`
  - **User**: `foodshare_user`
  - **Password**: Натисніть "Show" та скопіюйте

⚠️ **ВАЖЛИВО**: Пароль показується тільки один раз! Збережіть його в безпечному місці.

---

## Крок 3: Підключення до Backend сервісу

### 3.1. Відкрийте налаштування Backend

1. Перейдіть до вашого Backend Web Service (якщо вже створений)
2. Або створіть новий (див. QUICK_DEPLOY.md)
3. Натисніть на назву сервісу
4. Перейдіть на вкладку **"Environment"**

### 3.2. Додайте змінні середовища

**Варіант 1: Через Internal Database URL (автоматично)**

1. На сторінці бази даних знайдіть секцію **"Connections"**
2. Знайдіть кнопку **"Connect"** або **"Link"** біля вашого Backend сервісу
3. Render автоматично додасть змінні:
   ```
   DATABASE_URL=postgresql://...
   ```

**Варіант 2: Вручну (окремі змінні)**

Додайте ці змінні в Environment Variables вашого Backend:

```
# Database Configuration
DB_HOST=dpg-xxxxx-a.frankfurt-postgres.render.com
DB_PORT=5432
DB_NAME=foodshare
DB_USER=foodshare_user
DB_PASSWORD=ваш-пароль-з-render
```

Або якщо ваш код використовує `DATABASE_URL`:

```
DATABASE_URL=postgresql://foodshare_user:пароль@dpg-xxxxx-a.frankfurt-postgres.render.com:5432/foodshare
```

### 3.3. Збережіть змінні

1. Натисніть **"Save Changes"**
2. Render автоматично перезапустить сервіс

---

## Крок 4: Перевірка підключення

### 4.1. Перевірте логи Backend

1. Перейдіть до вашого Backend сервісу
2. Відкрийте вкладку **"Logs"**
3. Перевірте, чи немає помилок підключення до бази даних
4. Має бути щось на кшталт:
   ```
   ✅ Database connected successfully
   🚀 Server running on port 10000
   ```

### 4.2. Перевірте через API

1. Відкрийте ваш Backend URL: `https://ваш-backend.onrender.com/api/health`
2. Має повернутися: `{"status":"ok","message":"Food Share API is running"}`

---

## Крок 5: Ініціалізація бази даних

### 5.1. Підключення через Render Dashboard

1. На сторінці бази даних знайдіть кнопку **"Connect"** або **"psql"**
2. Render відкриє вбудований термінал
3. Або скопіюйте команду для підключення локально

### 5.2. Виконання SQL скриптів

**Варіант 1: Через Render Dashboard (найпростіше)**

1. На сторінці бази даних → **"Connect"** → **"psql"**
2. Відкриється термінал
3. Скопіюйте вміст файлу `backend/database/schema.sql`
4. Вставте в термінал та натисніть Enter
5. Повторіть для інших SQL файлів:
   - `add_reviews_table.sql`
   - `add_notifications_and_admin.sql`
   - `add_badges_and_ratings.sql`
   - `add_cover_image.sql`

**Варіант 2: Через pgAdmin (локально)**

1. Встановіть [pgAdmin](https://www.pgadmin.org/)
2. Створіть нове підключення:
   - **Host**: `dpg-xxxxx-a.frankfurt-postgres.render.com`
   - **Port**: `5432`
   - **Database**: `foodshare`
   - **Username**: `foodshare_user`
   - **Password**: ваш пароль
3. Підключіться
4. Відкрийте Query Tool
5. Виконайте SQL скрипти

**Варіант 3: Через Node.js скрипт (якщо є доступ до сервера)**

1. Додайте змінні середовища в Render
2. Створіть тимчасовий скрипт для ініціалізації
3. Або виконайте локально з підключенням до production DB

---

## Крок 6: Налаштування безпеки

### 6.1. Обмеження доступу (опціонально)

1. На сторінці бази даних → **"Settings"**
2. Можна налаштувати IP whitelist (для production)
3. Для Free tier залиште за замовчуванням

### 6.2. Резервне копіювання

1. **Free tier**: Автоматичні щоденні бек-апи (зберігаються 7 днів)
2. **Starter tier**: Бек-апи зберігаються 30 днів
3. Можна створити ручний бек-ап: **"Backups"** → **"Create Backup"**

---

## ⚠️ Важливі моменти

### Free Tier обмеження:

- ✅ 1 база даних
- ✅ 90 днів зберігання
- ⚠️ База "засинає" після 90 днів неактивності (потрібно розбудити)
- ⚠️ Обмеження по розміру (до 1 GB)
- ⚠️ Немає автоматичного масштабування

### Рекомендації:

1. **Збережіть пароль** в безпечному місці (1Password, LastPass)
2. **Не комітьте** паролі в Git
3. **Використовуйте** Internal Database URL для автоматичного підключення
4. **Перевіряйте** логи після змін

---

## 🔧 Troubleshooting

### Помилка підключення:

```
Error: Connection refused
```

**Рішення:**
- Перевірте, чи база даних в статусі "Available"
- Перевірте правильність Host, Port, Database, User, Password
- Перевірте, чи Backend сервіс запущений

### База даних "спить":

```
Error: Database is sleeping
```

**Рішення:**
1. Зайдіть на сторінку бази даних
2. Натисніть **"Wake Up"** або зробіть будь-який запит
3. Зачекайте 1-2 хвилини

### Помилка автентифікації:

```
Error: password authentication failed
```

**Рішення:**
- Перевірте пароль (натисніть "Show" на сторінці бази даних)
- Переконайтеся, що використовуєте правильного User
- Перевірте, чи змінні середовища правильно встановлені

---

## 📝 Швидка довідка

### Де знайти дані підключення:

1. Render Dashboard → Ваша база даних
2. Секція **"Connections"**
3. Скопіюйте Internal Database URL або окремі параметри

### Як додати змінні в Backend:

1. Backend сервіс → **"Environment"**
2. **"Add Environment Variable"**
3. Додайте:
   - `DB_HOST=...`
   - `DB_PORT=5432`
   - `DB_NAME=...`
   - `DB_USER=...`
   - `DB_PASSWORD=...`
4. **"Save Changes"**

### Як виконати SQL:

1. База даних → **"Connect"** → **"psql"**
2. Або використайте pgAdmin з External Connection даними

---

**Готово!** Ваша база даних налаштована та готова до використання! 🎉

Якщо виникли проблеми, перевірте логи Backend сервісу або зверніться до документації Render.

