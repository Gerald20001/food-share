-- Add more badges
INSERT INTO badges (code, name_en, name_uk, description_en, description_uk, icon, color, requirement_type, requirement_value) VALUES
('community_leader', 'Community Leader', 'Лідер спільноти', 'Helped 100+ people through food sharing', 'Допомогли 100+ людям через обмін їжею', '👑', '#ff6b6b', 'custom', 100),
('eco_warrior', 'Eco Warrior', 'Еко-воїн', 'Prevented 1000kg of food waste', 'Запобігли 1000кг харчових відходів', '🌍', '#51cf66', 'custom', 1000),
('night_owl', 'Night Owl', 'Нічна сова', 'Completed 10 reservations after 8 PM', 'Завершили 10 резервацій після 20:00', '🦉', '#764ba2', 'custom', 10),
('early_riser', 'Early Riser', 'Ранкова пташка', 'Completed 10 reservations before 8 AM', 'Завершили 10 резервацій до 8:00', '🌅', '#ffd43b', 'custom', 10),
('weekend_warrior', 'Weekend Warrior', 'Вихідний воїн', 'Completed 20 reservations on weekends', 'Завершили 20 резервацій у вихідні', '🎯', '#ff922b', 'custom', 20),
('perfect_score', 'Perfect Score', 'Ідеальний бал', 'Maintained 5.0 rating for 10+ reviews', 'Підтримували рейтинг 5.0 для 10+ відгуків', '💯', '#339af0', 'custom', 10),
('speed_demon', 'Speed Demon', 'Швидкий демон', 'Completed reservation within 1 hour of request', 'Завершили резервацію протягом 1 години після запиту', '⚡', '#ff6b6b', 'custom', 1),
('loyal_member', 'Loyal Member', 'Вірний член', 'Active member for 1 year', 'Активний член протягом 1 року', '💎', '#667eea', 'custom', 365),
('social_butterfly', 'Social Butterfly', 'Соціальна метелик', 'Left reviews for 20+ different organizations', 'Залишили відгуки для 20+ різних організацій', '🦋', '#ffd43b', 'custom', 20),
('food_saver', 'Food Saver', 'Рятівник їжі', 'Saved 500+ food items from waste', 'Врятували 500+ продуктів від відходів', '🍽️', '#51cf66', 'custom', 500)
ON CONFLICT (code) DO NOTHING;

