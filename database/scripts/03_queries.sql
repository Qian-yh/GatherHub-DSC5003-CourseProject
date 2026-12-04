-- GatherHub: views and core queries
-- Constructs used: joins in FROM/WHERE, LEFT OUTER JOIN, GROUP BY / HAVING, aggregates, nested queries with IN / EXISTS / ALL, UNION, EXCEPT-style division with NOT EXISTS, and views.

-- A. Views

-- A1. Amount each member owes on each expense, by split rule.
-- One SELECT per share_type, combined with UNION (no CASE needed).
CREATE VIEW v_owed AS
    SELECT s.expense_id, s.user_id,
           e.amount / (SELECT COUNT(*)
                       FROM expense_shares s2
                       WHERE s2.expense_id = s.expense_id) AS owed
    FROM expense_shares s, expenses e
    WHERE s.expense_id = e.expense_id AND s.share_type = 'equal'
  UNION
    SELECT s.expense_id, s.user_id, s.share_value AS owed
    FROM expense_shares s
    WHERE s.share_type = 'fixed'
  UNION
    SELECT s.expense_id, s.user_id, e.amount * s.share_value / 100 AS owed
    FROM expense_shares s, expenses e
    WHERE s.expense_id = e.expense_id AND s.share_type = 'percentage'
  UNION
    SELECT s.expense_id, s.user_id,
           e.amount * s.share_value / (SELECT SUM(s2.share_value)
                                       FROM expense_shares s2
                                       WHERE s2.expense_id = s.expense_id) AS owed
    FROM expense_shares s, expenses e
    WHERE s.expense_id = e.expense_id AND s.share_type = 'share';

-- A2. Total paid by each member in each group.
-- The UNION with a zero row per member guarantees every member appears,
-- even if they paid nothing (so later subtractions never meet NULL).
CREATE VIEW v_paid_by_member AS
    SELECT group_id, user_id, SUM(paid) AS total_paid
    FROM (SELECT e.group_id, p.user_id, p.expense_id, p.paid_amount AS paid
          FROM expense_payers p, expenses e
          WHERE p.expense_id = e.expense_id
        UNION
          SELECT m.group_id, m.user_id, NULL, 0
          FROM group_members m) AS pays
    GROUP BY group_id, user_id;

-- A3. Total owed by each member in each group (same technique).
CREATE VIEW v_owed_by_member AS
    SELECT group_id, user_id, SUM(owed) AS total_owed
    FROM (SELECT e.group_id, o.user_id, o.expense_id, o.owed
          FROM v_owed o, expenses e
          WHERE o.expense_id = e.expense_id
        UNION
          SELECT m.group_id, m.user_id, NULL, 0
          FROM group_members m) AS owes
    GROUP BY group_id, user_id;

-- A4. Balance of each member in each group: paid - owed.
-- Positive = others owe this member; negative = this member owes.
CREATE VIEW v_balance AS
    SELECT p.group_id, p.user_id, p.total_paid, o.total_owed,
           p.total_paid - o.total_owed AS balance
    FROM v_paid_by_member p, v_owed_by_member o
    WHERE p.group_id = o.group_id AND p.user_id = o.user_id;

-- A5. Average score of each candidate.
CREATE VIEW v_candidate_score AS
    SELECT c.activity_id, c.candidate_id, c.title,
           COUNT(v.vote_id) AS votes, AVG(v.vote_value) AS avg_score
    FROM candidates c LEFT OUTER JOIN votes v ON c.candidate_id = v.candidate_id
    GROUP BY c.activity_id, c.candidate_id, c.title;

-- B. Queries

-- Q1. Members of each group with their role (join of three tables).
SELECT g.name AS group_name, u.username, m.role, m.joined_at
FROM activity_groups g, group_members m, users u
WHERE g.group_id = m.group_id AND m.user_id = u.user_id
ORDER BY g.group_id, m.role, u.username;

-- Q2. Timeline of a group: activities with the number of confirmed participants (LEFT OUTER JOIN keeps activities with no one joined).
SELECT a.activity_id, a.title, a.start_time, a.status,
       COUNT(p.user_id) AS joined_count
FROM activities a LEFT OUTER JOIN activity_participants p
     ON a.activity_id = p.activity_id AND p.status = 'joined'
WHERE a.group_id = 1
GROUP BY a.activity_id, a.title, a.start_time, a.status
ORDER BY a.start_time;

-- Q3. Votes and average score per candidate (view built with GROUP BY and aggregates over a LEFT OUTER JOIN, so unvoted candidates show).
SELECT activity_id, candidate_id, title, votes, avg_score
FROM v_candidate_score
ORDER BY activity_id, avg_score DESC;

-- Q4. Winning candidate of each activity: no other candidate of the same activity has a higher average score (nested query with NOT EXISTS).
SELECT s.activity_id, s.candidate_id, s.title, s.avg_score
FROM v_candidate_score s
WHERE s.avg_score IS NOT NULL
  AND NOT EXISTS
      (SELECT s2.candidate_id
       FROM v_candidate_score s2
       WHERE s2.activity_id = s.activity_id
         AND s2.avg_score > s.avg_score);

-- Q5. Who owes how much on each expense (uses view v_owed).
SELECT o.expense_id, e.description, u.username, s.share_type, o.owed
FROM v_owed o, expenses e, expense_shares s, users u
WHERE o.expense_id = e.expense_id
  AND s.expense_id = o.expense_id AND s.user_id = o.user_id
  AND o.user_id = u.user_id
ORDER BY o.expense_id, u.username;

-- Q6. Expenses paid by more than one person (GROUP BY ... HAVING).
SELECT e.expense_id, e.description, e.amount,
       COUNT(p.user_id) AS payers, SUM(p.paid_amount) AS paid_total
FROM expenses e, expense_payers p
WHERE e.expense_id = p.expense_id
GROUP BY e.expense_id, e.description, e.amount
HAVING COUNT(p.user_id) > 1;

-- Q7. Settlement balances of a group (uses view v_balance), Sum of balances in a group is always 0.
SELECT b.group_id, u.username, b.total_paid, b.total_owed, b.balance
FROM v_balance b, users u
WHERE b.user_id = u.user_id AND b.group_id = 1
ORDER BY b.balance;

-- Q8. Debtors and creditors of a group, the input of the settlement step.
SELECT u.username, b.balance
FROM v_balance b, users u
WHERE b.user_id = u.user_id AND b.group_id = 1 AND b.balance < 0
UNION
SELECT u.username, b.balance
FROM v_balance b, users u
WHERE b.user_id = u.user_id AND b.group_id = 1 AND b.balance > 0
ORDER BY balance;

-- Q9. Budget dashboard per group: Planned (sum of category budgets), Booked (sum of bookings), Paid (sum of expenses), Remaining.
SELECT g.group_id, g.name, g.total_budget,
       (SELECT SUM(b.planned_amount) FROM budgets  b WHERE b.group_id = g.group_id) AS planned,
       (SELECT SUM(k.total_cost)     FROM bookings k WHERE k.group_id = g.group_id) AS booked,
       (SELECT SUM(e.amount)         FROM expenses e WHERE e.group_id = g.group_id) AS paid,
       g.total_budget -
       (SELECT SUM(e.amount)         FROM expenses e WHERE e.group_id = g.group_id) AS remaining
FROM activity_groups g;

-- Q10. Members who joined EVERY activity of their group (relational division with NOT EXISTS ... NOT EXISTS).
SELECT m.group_id, u.username
FROM group_members m, users u
WHERE m.user_id = u.user_id
  AND NOT EXISTS
      (SELECT a.activity_id
       FROM activities a
       WHERE a.group_id = m.group_id
         AND NOT EXISTS
             (SELECT p.user_id
              FROM activity_participants p
              WHERE p.activity_id = a.activity_id
                AND p.user_id = m.user_id
                AND p.status = 'joined'));

-- Q11. Pending settlements with names (join through users twice).
SELECT s.settlement_id, g.name AS group_name,
       f.username AS from_user, t.username AS to_user, s.amount, s.status
FROM settlements s, activity_groups g, users f, users t
WHERE s.group_id = g.group_id
  AND s.from_user_id = f.user_id AND s.to_user_id = t.user_id
  AND s.status = 'pending';

-- Q12. Integrity check: expenses whose payers do not add up to the amount (should return no rows; the transaction in step 4 guarantees this).
SELECT e.expense_id, e.amount, SUM(p.paid_amount) AS paid_total
FROM expenses e, expense_payers p
WHERE e.expense_id = p.expense_id
GROUP BY e.expense_id, e.amount
HAVING SUM(p.paid_amount) <> e.amount;