-- GatherHub: indexes and query plans
-- CREATE INDEX index_name ON table_name (column_list);
-- index the attributes used in WHERE, join, GROUP BY and ORDER BY;
-- in a composite index put the equality column first, the range/ ordering column second; 
-- a covering index answers the query from the index alone; check plans with EXPLAIN.
-- InnoDB already builds an index for every PRIMARY KEY, UNIQUE and
-- FOREIGN KEY column, so the indexes below are composite indexes for the main access paths.

-- 0. What indexes exist already
SHOW INDEX FROM expenses;
SHOW INDEX FROM expense_payers;

-- 1. BEFORE: plans of four frequent queries

-- P1. Group timeline, ordered by time (Q2 in step 3)
EXPLAIN SELECT activity_id, title, start_time
        FROM activities
        WHERE group_id = 1
        ORDER BY start_time;

-- P2. Expenses of a group in a date range (expense list page)
EXPLAIN SELECT expense_id, description, amount
        FROM expenses
        WHERE group_id = 1
          AND expense_date BETWEEN '2026-12-20' AND '2026-12-24';

-- P3. Pending settlements of a group (settlement page)
EXPLAIN SELECT settlement_id, from_user_id, to_user_id, amount
        FROM settlements
        WHERE group_id = 2 AND status = 'pending';

-- P4. Total paid per user (part of v_paid_by_member)
EXPLAIN SELECT user_id, SUM(paid_amount)
        FROM expense_payers
        GROUP BY user_id;

-- 2. Create the indexes

-- timeline: equality on group_id, then ordering on start_time
CREATE INDEX idx_activities_group_time
    ON activities (group_id, start_time);

-- expense list: equality on group_id, then range on expense_date
CREATE INDEX idx_expenses_group_date
    ON expenses (group_id, expense_date);

-- settlement page: equality on both columns
CREATE INDEX idx_settlements_group_status
    ON settlements (group_id, status);

-- covering index for "how much did each user pay":
-- user_id for the GROUP BY, paid_amount so the sum is read from the index
CREATE INDEX idx_payers_user_amount
    ON expense_payers (user_id, paid_amount);

-- same idea for shares, used by v_owed_by_member
CREATE INDEX idx_shares_user
    ON expense_shares (user_id, expense_id);

-- bookings listed per group and status (budget "Booked" figure)
CREATE INDEX idx_bookings_group_status
    ON bookings (group_id, status);

-- 3. AFTER: the same four plans
-- Expected changes in the EXPLAIN output:
-- key = the new idx_... index instead of the FK index
-- Extra = no "Using filesort" for P1 (index already sorted)
-- type  = range for P2 instead of ref + row filtering
-- Extra = "Using index" for P4 (covering index)
-- With the small sample data the optimizer may still choose a table
-- scan (type = ALL) because scanning a few rows is cheaper than using
-- an index; the plan difference is what matters for the report.
EXPLAIN SELECT activity_id, title, start_time
        FROM activities
        WHERE group_id = 1
        ORDER BY start_time;

EXPLAIN SELECT expense_id, description, amount
        FROM expenses
        WHERE group_id = 1
          AND expense_date BETWEEN '2026-12-20' AND '2026-12-24';

EXPLAIN SELECT settlement_id, from_user_id, to_user_id, amount
        FROM settlements
        WHERE group_id = 2 AND status = 'pending';

EXPLAIN SELECT user_id, SUM(paid_amount)
        FROM expense_payers
        GROUP BY user_id;

-- 4. Indexes deliberately NOT created, and why
-- users(email), votes(candidate_id, user_id): already UNIQUE indexes.
-- group_members(user_id), expense_shares(user_id), ...: InnoDB created these automatically for the FOREIGN KEY constraints.
-- expenses(description), activities(location): never used in a WHERE condition, and text indexes cost space on every insert.
SHOW INDEX FROM expenses;
