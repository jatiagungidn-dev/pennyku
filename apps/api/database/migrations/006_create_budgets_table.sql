CREATE TABLE IF NOT EXISTS budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    amount NUMERIC(16, 2) NOT NULL,
    month SMALLINT NOT NULL,
    year SMALLINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT budgets_amount_positive CHECK (amount > 0),
    CONSTRAINT budgets_month_valid CHECK (month BETWEEN 1 AND 12),
    CONSTRAINT budgets_year_valid CHECK (year >= 2000),
    CONSTRAINT budgets_user_category_period_unique UNIQUE (user_id, category_id, month, year)
);

CREATE INDEX idx_budgets_user_period ON budgets(user_id, month, year);
CREATE INDEX idx_budgets_category ON budgets(category_id);