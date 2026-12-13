-- User ratings and statistics table
CREATE TABLE IF NOT EXISTS user_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE NOT NULL,
    total_announcements INTEGER DEFAULT 0,
    total_reservations INTEGER DEFAULT 0,
    total_completed_reservations INTEGER DEFAULT 0,
    total_reviews_received INTEGER DEFAULT 0,
    average_rating DECIMAL(3, 2) DEFAULT 0,
    total_points INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Badges table
CREATE TABLE IF NOT EXISTS badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name_en VARCHAR(255) NOT NULL,
    name_uk VARCHAR(255),
    description_en TEXT,
    description_uk TEXT,
    icon VARCHAR(50) NOT NULL,
    color VARCHAR(20) DEFAULT '#667eea',
    requirement_type VARCHAR(50) NOT NULL, -- 'announcements', 'reservations', 'reviews', 'points', 'custom'
    requirement_value INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User badges (many-to-many relationship)
CREATE TABLE IF NOT EXISTS user_badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    badge_id UUID REFERENCES badges(id) ON DELETE CASCADE NOT NULL,
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, badge_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_user_stats_user ON user_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge ON user_badges(badge_id);
CREATE INDEX IF NOT EXISTS idx_badges_code ON badges(code);

-- Trigger for user_stats updated_at
DROP TRIGGER IF EXISTS update_user_stats_updated_at ON user_stats;
CREATE TRIGGER update_user_stats_updated_at BEFORE UPDATE ON user_stats
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default badges
INSERT INTO badges (code, name_en, name_uk, description_en, description_uk, icon, color, requirement_type, requirement_value) VALUES
('first_announcement', 'First Step', 'Перший крок', 'Created your first announcement', 'Створили перше оголошення', '🎯', '#51cf66', 'announcements', 1),
('announcement_master', 'Announcement Master', 'Майстер оголошень', 'Created 10 announcements', 'Створили 10 оголошень', '⭐', '#ffd43b', 'announcements', 10),
('announcement_legend', 'Announcement Legend', 'Легенда оголошень', 'Created 50 announcements', 'Створили 50 оголошень', '👑', '#ff6b6b', 'announcements', 50),
('first_reservation', 'Helper', 'Помічник', 'Completed your first reservation', 'Завершили першу резервацію', '🤝', '#339af0', 'reservations', 1),
('volunteer_hero', 'Volunteer Hero', 'Герой-волонтер', 'Completed 10 reservations', 'Завершили 10 резервацій', '🦸', '#667eea', 'reservations', 10),
('volunteer_champion', 'Volunteer Champion', 'Чемпіон-волонтер', 'Completed 50 reservations', 'Завершили 50 резервацій', '🏆', '#764ba2', 'reservations', 50),
('five_star', 'Five Star', 'Five Stars', 'Received 5-star rating', 'Received 5-star rating', '⭐', '#ffd43b', 'reviews', 5),
('popular', 'Popular', 'Popular', 'Received 10 reviews', 'Received 10 reviews', '🔥', '#ff922b', 'reviews', 10),
('trusted', 'Trusted', 'Trusted', 'Received 50 reviews with 4+ rating', 'Received 50 reviews with 4+ rating', '✅', '#51cf66', 'reviews', 50),
('early_bird', 'Early Bird', 'Early Bird', 'Joined in first month', 'Joined in first month', '🐦', '#339af0', 'custom', 1)
ON CONFLICT (code) DO NOTHING;

