# 📊 SQL Скрипти для ініціалізації бази даних

Після створення PostgreSQL бази даних на Render/Railway/Supabase, виконайте ці SQL скрипти **в такому порядку**:

## Порядок виконання:

### 1. Основна схема бази даних
```sql
-- Виконайте schema.sql
```
Або скопіюйте вміст `backend/database/schema.sql` в SQL редактор

### 2. Додаткові таблиці
```sql
-- Виконайте add_reviews_table.sql
-- Виконайте add_notifications_and_admin.sql
-- Виконайте add_badges_and_ratings.sql
-- Виконайте add_cover_image.sql
-- Виконайте add_more_badges.sql (опціонально)
```

## Швидкий спосіб:

1. **Render**: Dashboard → Database → Connect → PgAdmin або вбудований редактор
2. **Railway**: Database → Query → Вставте SQL
3. **Supabase**: SQL Editor → New Query → Вставте SQL

## Альтернатива через Node.js:

Якщо у вас є доступ до сервера, можете виконати:

```bash
# На Render/Railway через SSH або локально з підключенням до production DB
cd backend
node database/init.js
node database/add_reviews.js
node database/add_notifications_and_admin.js
node database/add_badges_and_ratings.js
node database/add_more_badges.js
```

## Перевірка:

Після виконання перевірте, що таблиці створені:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

Має бути:
- users
- announcements
- reservations
- reviews
- notifications
- badges
- user_badges
- user_stats

---

**Важливо**: Не виконуйте скрипти двічі! Вони містять `IF NOT EXISTS`, але краще перевірити спочатку.

