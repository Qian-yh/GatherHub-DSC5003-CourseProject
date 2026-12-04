-- GatherHub: triggers and transactions
-- Triggers: MySQL expresses the same event / condition / action as CREATE TRIGGER ... FOR EACH ROW BEGIN IF cond THEN SIGNAL ... END IF; END DELIMITER is only a mysql-client setting so the BEGIN...END block can contain semicolons.
-- Transactions: START TRANSACTION ... COMMIT / ROLLBACK

-- A. Triggers: rules that span several tables, which CHECK cannot express
DELIMITER $$

-- T1. A payer must be a member of the group the expense belongs to.
CREATE TRIGGER trg_payer_is_member
  BEFORE INSERT ON expense_payers
  FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT * FROM expenses e, group_members m
                 WHERE e.expense_id = NEW.expense_id
                   AND m.group_id = e.group_id
                   AND m.user_id = NEW.user_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payer is not a member of this group';
  END IF;
END$$

-- T2. A person who bears a share must be a member of the group.
CREATE TRIGGER trg_sharer_is_member
  BEFORE INSERT ON expense_shares
  FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT * FROM expenses e, group_members m
                 WHERE e.expense_id = NEW.expense_id
                   AND m.group_id = e.group_id
                   AND m.user_id = NEW.user_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Share holder is not a member of this group';
  END IF;
END$$

-- T3. Only members of the group may vote on its candidates.
CREATE TRIGGER trg_voter_is_member
  BEFORE INSERT ON votes
  FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT * FROM candidates c, activities a, group_members m
                 WHERE c.candidate_id = NEW.candidate_id
                   AND a.activity_id = c.activity_id
                   AND m.group_id = a.group_id
                   AND m.user_id = NEW.user_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Voter is not a member of this group';
  END IF;
END$$

-- T4. Both sides of a settlement must be members of the group.
CREATE TRIGGER trg_settlement_members
  BEFORE INSERT ON settlements
  FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT * FROM group_members m
                 WHERE m.group_id = NEW.group_id AND m.user_id = NEW.from_user_id)
     OR NOT EXISTS (SELECT * FROM group_members m
                 WHERE m.group_id = NEW.group_id AND m.user_id = NEW.to_user_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Settlement users must be members of this group';
  END IF;
END$$

DELIMITER ;

-- B. Transactions (Lecture 12): several statements succeed or fail together, so the database never shows a half-recorded expense.

-- TX1. Record a new expense with two payers and an equal split. Four statements; either all are stored or none.
START TRANSACTION;
INSERT INTO expenses (expense_id, group_id, activity_id, description, amount, expense_date, creator_id)
    VALUES (7, 1, 3, 'Karaoke after dinner', 1600.00, '2026-12-21', 2);
INSERT INTO expense_payers (expense_id, user_id, paid_amount) VALUES (7, 2, 1000.00), (7, 3, 600.00);
INSERT INTO expense_shares (expense_id, user_id, share_type, share_value)
    VALUES (7, 1, 'equal', NULL), (7, 2, 'equal', NULL), (7, 3, 'equal', NULL), (7, 4, 'equal', NULL);
-- consistency check before committing: payers must add up to the amount
SELECT e.expense_id, e.amount, SUM(p.paid_amount) AS paid_total
FROM expenses e, expense_payers p
WHERE e.expense_id = p.expense_id AND e.expense_id = 7
GROUP BY e.expense_id, e.amount;
COMMIT;

-- TX2. Same operation with a mistake (payers add up to 1500, not 1800): the check shows the mismatch, so the application issues ROLLBACK and nothing from this expense remains in the database.
START TRANSACTION;
INSERT INTO expenses (expense_id, group_id, activity_id, description, amount, expense_date, creator_id)
    VALUES (8, 1, 4, 'Fuji lunch', 1800.00, '2026-12-22', 1);
INSERT INTO expense_payers (expense_id, user_id, paid_amount) VALUES (8, 1, 1000.00), (8, 2, 500.00);
INSERT INTO expense_shares (expense_id, user_id, share_type, share_value) VALUES (8, 1, 'equal', NULL), (8, 2, 'equal', NULL);
SELECT e.expense_id, e.amount, SUM(p.paid_amount) AS paid_total
FROM expenses e, expense_payers p
WHERE e.expense_id = p.expense_id AND e.expense_id = 8
GROUP BY e.expense_id, e.amount;
ROLLBACK;
-- expense 8 is gone:
SELECT expense_id, description FROM expenses WHERE expense_id IN (7, 8);

-- TX3. Mark a settlement as paid (status and timestamp change together).
START TRANSACTION;
UPDATE settlements
SET status = 'done', settled_at = '2026-12-31 15:00:00'
WHERE settlement_id = 2;
COMMIT;
SELECT settlement_id, status, settled_at FROM settlements;