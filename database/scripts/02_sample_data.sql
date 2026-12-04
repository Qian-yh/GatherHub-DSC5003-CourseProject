-- GatherHub: sample data
-- INSERT INTO table (columns) VALUES.
-- Two groups: a 4-person Tokyo trip (group 1) and a 3-person year-end dinner (group 2). The data exercises every split type and a multi-payer expense so the settlement queries have something to compute.

-- users
INSERT INTO users (user_id, username, email, password_hash, created_at) VALUES
    (1, 'alice', 'alice@example.com', 'hash_alice', '2026-11-01 09:00:00'),
    (2, 'bob',   'bob@example.com',   'hash_bob',   '2026-11-01 09:05:00'),
    (3, 'carol', 'carol@example.com', 'hash_carol', '2026-11-02 10:00:00'),
    (4, 'dave',  'dave@example.com',  'hash_dave',  '2026-11-02 10:30:00'),
    (5, 'erin',  'erin@example.com',  'hash_erin',  '2026-11-03 11:00:00'),
    (6, 'frank', 'frank@example.com', 'hash_frank', '2026-11-03 11:30:00');

-- activity_groups
INSERT INTO activity_groups (group_id, name, type, start_date, end_date, total_budget, creator_id) VALUES
    (1, 'Tokyo Trip',       'travel', '2026-12-20', '2026-12-24', 26000.00, 1),
    (2, 'Year-end Dinner',  'party',  '2026-12-30', '2026-12-30',  3000.00, 5);

-- group_members
INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES
    (1, 1, 'admin',  '2026-11-05 12:00:00'),
    (1, 2, 'member', '2026-11-05 12:10:00'),
    (1, 3, 'member', '2026-11-05 12:20:00'),
    (1, 4, 'member', '2026-11-06 08:00:00'),
    (2, 5, 'admin',  '2026-11-10 18:00:00'),
    (2, 6, 'member', '2026-11-10 18:05:00'),
    (2, 2, 'member', '2026-11-11 09:00:00');

-- activities
INSERT INTO activities (activity_id, group_id, title, type, start_time, end_time, location, status) VALUES
    (1, 1, 'Flight to Tokyo',  'transport',     '2026-12-20 08:00:00', '2026-12-20 13:00:00', 'HKG -> NRT',        'confirmed'),
    (2, 1, 'Hotel Shinjuku',   'accommodation', '2026-12-20 15:00:00', '2026-12-24 11:00:00', 'Shinjuku, Tokyo',   'confirmed'),
    (3, 1, 'Sushi dinner',     'meal',          '2026-12-21 19:00:00', '2026-12-21 21:00:00', 'Tsukiji',           'planned'),
    (4, 1, 'Mt Fuji day trip', 'tour',          '2026-12-22 07:00:00', '2026-12-22 19:00:00', 'Kawaguchiko',       'planned'),
    (5, 2, 'Dinner venue',     'meal',          '2026-12-30 19:00:00', '2026-12-30 22:00:00', 'Tsim Sha Tsui',     'planned');

-- activity_participants
INSERT INTO activity_participants (activity_id, user_id, status) VALUES
    (1, 1, 'joined'), (1, 2, 'joined'), (1, 3, 'joined'), (1, 4, 'joined'),
    (2, 1, 'joined'), (2, 2, 'joined'), (2, 3, 'joined'), (2, 4, 'joined'),
    (3, 1, 'joined'), (3, 2, 'joined'), (3, 3, 'joined'), (3, 4, 'pending'),
    (4, 1, 'joined'), (4, 2, 'joined'),
    (5, 5, 'joined'), (5, 6, 'joined'), (5, 2, 'joined');

-- candidates
INSERT INTO candidates (candidate_id, activity_id, title, description, submitter_id, status) VALUES
    (1, 3, 'Sushi Dai',        'Famous counter sushi, long queue',      2, 'open'),
    (2, 3, 'Sushi Zanmai',     'Chain, no queue, open late',            3, 'open'),
    (3, 5, 'Hotpot place',     'Hotpot, good for a group',              5, 'open'),
    (4, 5, 'Italian bistro',   'Quieter, set menu',                     6, 'open');

-- votes (one per member per candidate; vote_value 1..5)
INSERT INTO votes (vote_id, candidate_id, user_id, vote_value, comment, created_at) VALUES
    (1, 1, 1, 5, 'Worth the queue',        '2026-11-20 10:00:00'),
    (2, 1, 2, 4, NULL,                     '2026-11-20 10:05:00'),
    (3, 1, 3, 3, 'Queue is too long',      '2026-11-20 10:10:00'),
    (4, 2, 1, 3, NULL,                     '2026-11-20 10:15:00'),
    (5, 2, 2, 2, NULL,                     '2026-11-20 10:20:00'),
    (6, 2, 3, 5, 'Convenient',             '2026-11-20 10:25:00'),
    (7, 2, 4, 4, NULL,                     '2026-11-20 10:30:00'),
    (8, 3, 5, 5, NULL,                     '2026-11-21 20:00:00'),
    (9, 3, 6, 2, 'Too spicy for me',       '2026-11-21 20:05:00'),
    (10, 3, 2, 4, NULL,                    '2026-11-21 20:10:00'),
    (11, 4, 5, 3, NULL,                    '2026-11-21 20:15:00'),
    (12, 4, 6, 5, NULL,                    '2026-11-21 20:20:00');

-- bookings (booking 3 is group-level: activity_id is NULL)
INSERT INTO bookings (booking_id, group_id, activity_id, type, provider, total_cost, status) VALUES
    (1, 1, 2,    'hotel',      'Hotel Gracery Shinjuku', 8000.00,  'confirmed'),
    (2, 1, 1,    'flight',     'ANA',                    12000.00, 'confirmed'),
    (3, 1, NULL, 'insurance',  'AXA Travel',             400.00,   'confirmed'),
    (4, 2, 5,    'restaurant', 'Haidilao TST',           1500.00,  'pending');

-- booking_participants
INSERT INTO booking_participants (booking_id, user_id, status) VALUES
    (1, 1, 'joined'), (1, 2, 'joined'), (1, 3, 'joined'), (1, 4, 'joined'),
    (2, 1, 'joined'), (2, 2, 'joined'), (2, 3, 'joined'), (2, 4, 'joined'),
    (3, 1, 'joined'), (3, 2, 'joined'),
    (4, 5, 'joined'), (4, 6, 'joined'), (4, 2, 'pending');

-- expenses (expense 4 is group-level: activity_id is NULL)
INSERT INTO expenses (expense_id, group_id, activity_id, description, amount, expense_date, creator_id) VALUES
    (1, 1, 2,    'Hotel, 4 nights',     8000.00,  '2026-12-20', 1),
    (2, 1, 3,    'Sushi dinner',        2400.00,  '2026-12-21', 3),
    (3, 1, 4,    'Fuji bus tickets',    1200.00,  '2026-12-22', 2),
    (4, 1, NULL, 'Travel insurance',    400.00,   '2026-12-10', 1),
    (5, 1, 1,    'Flight tickets',      12000.00, '2026-12-01', 4),
    (6, 2, 5,    'Year-end dinner',     1500.00,  '2026-12-30', 5);

-- expense_payers (expense 1 is paid by two people together)
INSERT INTO expense_payers (expense_id, user_id, paid_amount) VALUES
    (1, 1, 5000.00),
    (1, 2, 3000.00),
    (2, 3, 2400.00),
    (3, 2, 1200.00),
    (4, 1, 400.00),
    (5, 4, 12000.00),
    (6, 5, 1500.00);

-- expense_shares: who bears each expense and by which rule
-- equal: share_value unused (NULL), amount split evenly
-- fixed: share_value is the amount owed
-- percentage: share_value is the percent owed (sums to 100)
-- share: share_value is a weight; owed = amount * weight / sum(weights)
INSERT INTO expense_shares (expense_id, user_id, share_type, share_value) VALUES
    (1, 1, 'equal', NULL), (1, 2, 'equal', NULL), (1, 3, 'equal', NULL), (1, 4, 'equal', NULL),
    (2, 1, 'fixed', 1000.00), (2, 2, 'fixed', 800.00), (2, 3, 'fixed', 600.00),
    (3, 1, 'equal', NULL), (3, 2, 'equal', NULL),
    (4, 1, 'percentage', 50.00), (4, 2, 'percentage', 50.00),
    (5, 1, 'share', 1.00), (5, 2, 'share', 1.00), (5, 3, 'share', 2.00), (5, 4, 'share', 1.00),
    (6, 5, 'equal', NULL), (6, 6, 'equal', NULL), (6, 2, 'equal', NULL);

-- budgets planned amount per category
INSERT INTO budgets (budget_id, group_id, category, planned_amount) VALUES
    (1, 1, 'accommodation', 9000.00),
    (2, 1, 'transport',     13000.00),
    (3, 1, 'food',          3000.00),
    (4, 1, 'other',         1000.00),
    (5, 2, 'food',          2000.00),
    (6, 2, 'drinks',        1000.00);

-- settlements (transfers already generated for group 2; group 1 not yet settled)
INSERT INTO settlements (settlement_id, group_id, from_user_id, to_user_id, amount, status, settled_at) VALUES
    (1, 2, 6, 5, 500.00, 'done',    '2026-12-31 10:00:00'),
    (2, 2, 2, 5, 500.00, 'pending', NULL);
