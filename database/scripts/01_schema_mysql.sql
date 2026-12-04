-- GatherHub: relational schema (MySQL)
-- Translation :
-- entity set -> table, key -> PRIMARY KEY
-- M:N relationship set -> table whose PRIMARY KEY is the pair of FKs
-- key constraint (1 side) -> FK column in the "many" table
-- total participation -> NOT NULL on that FK
-- referential actions -> ON DELETE CASCADE / SET NULL / NO ACTION
-- Domains and general constraints:
-- data types VARCHAR / DECIMAL / DATETIME, DEFAULT values, CHECK
-- Note: the entity "groups" is named activity_groups because GROUPS is a reserved word in MySQL 8.
-- Note: key values (user_id, group_id, ...) and timestamps (created_at, joined_at) are supplied by the application when inserting.

-- 1. users: entity set
CREATE TABLE users (
    user_id        INTEGER      NOT NULL,
    username       VARCHAR(50)  NOT NULL,
    email          VARCHAR(100) NOT NULL,
    password_hash  CHAR(60)     NOT NULL,
    created_at     DATETIME     NOT NULL,
    PRIMARY KEY (user_id),
    UNIQUE (username),
    UNIQUE (email)
);

-- 2. activity_groups: entity set; "creates" relationship merge in (key constraint: one creator per group; total participation -> NOT NULL)
CREATE TABLE activity_groups (
    group_id      INTEGER       NOT NULL,
    name          VARCHAR(100)  NOT NULL,
    type          VARCHAR(30)   NOT NULL,
    start_date    DATE          NULL,
    end_date      DATE          NULL,
    total_budget  DECIMAL(12,2) NULL,
    creator_id    INTEGER       NOT NULL,
    PRIMARY KEY (group_id),
    FOREIGN KEY (creator_id) REFERENCES users (user_id)
        ON DELETE NO ACTION,
    CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date),
    CHECK (total_budget IS NULL OR total_budget >= 0)
);

-- 3. group_members: M:N relationship users <-> activity_groups
CREATE TABLE group_members (
    group_id   INTEGER      NOT NULL,
    user_id    INTEGER      NOT NULL,
    role       VARCHAR(10)  NOT NULL DEFAULT 'member',
    joined_at  DATETIME     NOT NULL,
    PRIMARY KEY (group_id, user_id),
    FOREIGN KEY (group_id) REFERENCES activity_groups (group_id)
        ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (user_id)
        ON DELETE CASCADE,
    CHECK (role IN ('admin', 'member'))
);

-- 4. activities: entity set owned by a group (timeline node)
CREATE TABLE activities (
    activity_id  INTEGER       NOT NULL,
    group_id     INTEGER       NOT NULL,
    title        VARCHAR(100)  NOT NULL,
    type         VARCHAR(30)   NOT NULL,
    start_time   DATETIME      NULL,
    end_time     DATETIME      NULL,
    location     VARCHAR(200)  NULL,
    status       VARCHAR(20)   NOT NULL DEFAULT 'planned',
    PRIMARY KEY (activity_id),
    FOREIGN KEY (group_id) REFERENCES activity_groups (group_id)
        ON DELETE CASCADE,
    CHECK (end_time IS NULL OR start_time IS NULL OR end_time >= start_time),
    CHECK (status IN ('planned', 'confirmed', 'done', 'cancelled'))
);

-- 5. activity_participants: M:N relationship activities <-> users
CREATE TABLE activity_participants (
    activity_id  INTEGER      NOT NULL,
    user_id      INTEGER      NOT NULL,
    status       VARCHAR(10)  NOT NULL DEFAULT 'pending',
    PRIMARY KEY (activity_id, user_id),
    FOREIGN KEY (activity_id) REFERENCES activities (activity_id)
        ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (user_id)
        ON DELETE CASCADE,
    CHECK (status IN ('joined', 'pending'))
);

-- 6. candidates: options proposed for an activity
CREATE TABLE candidates (
    candidate_id  INTEGER       NOT NULL,
    activity_id   INTEGER       NOT NULL,
    title         VARCHAR(100)  NOT NULL,
    description   VARCHAR(500)  NULL,
    submitter_id  INTEGER       NOT NULL,
    status        VARCHAR(20)   NOT NULL DEFAULT 'open',
    PRIMARY KEY (candidate_id),
    FOREIGN KEY (activity_id) REFERENCES activities (activity_id)
        ON DELETE CASCADE,
    FOREIGN KEY (submitter_id) REFERENCES users (user_id)
        ON DELETE NO ACTION,
    CHECK (status IN ('open', 'selected', 'rejected'))
);

-- 7. votes: M:N relationship candidates <-> users (UNIQUE (candidate_id, user_id): one vote per member per candidate)
CREATE TABLE votes (
    vote_id       INTEGER       NOT NULL,
    candidate_id  INTEGER       NOT NULL,
    user_id       INTEGER       NOT NULL,
    vote_value    INTEGER       NOT NULL,
    comment       VARCHAR(500)  NULL,
    created_at    DATETIME      NOT NULL,
    PRIMARY KEY (vote_id),
    UNIQUE (candidate_id, user_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates (candidate_id)
        ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (user_id)
        ON DELETE CASCADE,
    CHECK (vote_value BETWEEN 1 AND 5)
);

-- 8. bookings: entity set; activity_id optional (group booking)
CREATE TABLE bookings (
    booking_id   INTEGER        NOT NULL,
    group_id     INTEGER        NOT NULL,
    activity_id  INTEGER        NULL,
    type         VARCHAR(30)    NOT NULL,
    provider     VARCHAR(100)   NULL,
    total_cost   DECIMAL(12,2)  NOT NULL,
    status       VARCHAR(20)    NOT NULL DEFAULT 'pending',
    PRIMARY KEY (booking_id),
    FOREIGN KEY (group_id) REFERENCES activity_groups (group_id)
        ON DELETE CASCADE,
    FOREIGN KEY (activity_id) REFERENCES activities (activity_id)
        ON DELETE SET NULL,
    CHECK (total_cost >= 0),
    CHECK (status IN ('pending', 'confirmed', 'cancelled'))
);

-- 9. booking_participants: M:N relationship bookings <-> users
CREATE TABLE booking_participants (
    booking_id  INTEGER      NOT NULL,
    user_id     INTEGER      NOT NULL,
    status      VARCHAR(10)  NOT NULL DEFAULT 'joined',
    PRIMARY KEY (booking_id, user_id),
    FOREIGN KEY (booking_id) REFERENCES bookings (booking_id)
        ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (user_id)
        ON DELETE CASCADE,
    CHECK (status IN ('joined', 'pending'))
);

-- 10. expenses: entity set (the bill); activity_id optional
CREATE TABLE expenses (
    expense_id    INTEGER        NOT NULL,
    group_id      INTEGER        NOT NULL,
    activity_id   INTEGER        NULL,
    description   VARCHAR(200)   NOT NULL,
    amount        DECIMAL(12,2)  NOT NULL,
    expense_date  DATE           NOT NULL,
    creator_id    INTEGER        NOT NULL,
    PRIMARY KEY (expense_id),
    FOREIGN KEY (group_id) REFERENCES activity_groups (group_id)
        ON DELETE CASCADE,
    FOREIGN KEY (activity_id) REFERENCES activities (activity_id)
        ON DELETE SET NULL,
    FOREIGN KEY (creator_id) REFERENCES users (user_id)
        ON DELETE NO ACTION,
    CHECK (amount > 0)
);

-- 11. expense_payers: M:N relationship expenses <-> users (who paid)
CREATE TABLE expense_payers (
    expense_id   INTEGER        NOT NULL,
    user_id      INTEGER        NOT NULL,
    paid_amount  DECIMAL(12,2)  NOT NULL,
    PRIMARY KEY (expense_id, user_id),
    FOREIGN KEY (expense_id) REFERENCES expenses (expense_id)
        ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (user_id)
        ON DELETE CASCADE,
    CHECK (paid_amount > 0)
);

-- 12. expense_shares: M:N relationship expenses <-> users (who owes)
CREATE TABLE expense_shares (
    expense_id   INTEGER        NOT NULL,
    user_id      INTEGER        NOT NULL,
    share_type   VARCHAR(10)    NOT NULL DEFAULT 'equal',
    share_value  DECIMAL(12,2)  NULL,
    PRIMARY KEY (expense_id, user_id),
    FOREIGN KEY (expense_id) REFERENCES expenses (expense_id)
        ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (user_id)
        ON DELETE CASCADE,
    CHECK (share_type IN ('equal', 'fixed', 'percentage', 'share')),
    CHECK (share_value IS NULL OR share_value >= 0)
);

-- 13. budgets: planned amount per category per group
CREATE TABLE budgets (
    budget_id       INTEGER        NOT NULL,
    group_id        INTEGER        NOT NULL,
    category        VARCHAR(30)    NOT NULL,
    planned_amount  DECIMAL(12,2)  NOT NULL,
    PRIMARY KEY (budget_id),
    UNIQUE (group_id, category),
    FOREIGN KEY (group_id) REFERENCES activity_groups (group_id)
        ON DELETE CASCADE,
    CHECK (planned_amount >= 0)
);

-- 14. settlements: transfers generated by the settlement algorithm
CREATE TABLE settlements (
    settlement_id  INTEGER        NOT NULL,
    group_id       INTEGER        NOT NULL,
    from_user_id   INTEGER        NOT NULL,
    to_user_id     INTEGER        NOT NULL,
    amount         DECIMAL(12,2)  NOT NULL,
    status         VARCHAR(10)    NOT NULL DEFAULT 'pending',
    settled_at     DATETIME       NULL,
    PRIMARY KEY (settlement_id),
    FOREIGN KEY (group_id) REFERENCES activity_groups (group_id)
        ON DELETE CASCADE,
    FOREIGN KEY (from_user_id) REFERENCES users (user_id)
        ON DELETE NO ACTION,
    FOREIGN KEY (to_user_id) REFERENCES users (user_id)
        ON DELETE NO ACTION,
    CHECK (amount > 0),
    CHECK (from_user_id <> to_user_id),
    CHECK (status IN ('pending', 'done'))
);
