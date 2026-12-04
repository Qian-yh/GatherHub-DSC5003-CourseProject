package com.gatherhub.gatherhub_backend.mapper;

import com.gatherhub.gatherhub_backend.dto.ExpenseCreateDTO;
import org.apache.ibatis.annotations.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Mapper
public interface ExpenseMapper {

    @Select("SELECT COALESCE(MAX(expense_id), 0) + 1 FROM expenses")
    Integer nextExpenseId();

    @Insert("INSERT INTO expenses(expense_id, group_id, activity_id, description, amount, expense_date, creator_id) " +
            "VALUES(#{expenseId}, #{dto.groupId}, #{dto.activityId}, #{dto.description}, #{dto.amount}, #{dto.expenseDate}, #{dto.creatorId})")
    void insertExpense(@Param("expenseId") Integer expenseId, @Param("dto") ExpenseCreateDTO dto);

    @Insert("INSERT INTO expense_payers(expense_id, user_id, paid_amount) " +
            "VALUES(#{expenseId}, #{userId}, #{paidAmount})")
    void insertPayer(@Param("expenseId") Integer expenseId, @Param("userId") Integer userId, @Param("paidAmount") BigDecimal paidAmount);

    @Insert("INSERT INTO expense_shares(expense_id, user_id, share_type, share_value) " +
            "VALUES(#{expenseId}, #{userId}, #{shareType}, #{shareValue})")
    void insertShare(@Param("expenseId") Integer expenseId, @Param("userId") Integer userId,
                     @Param("shareType") String shareType, @Param("shareValue") BigDecimal shareValue);

    @Select("SELECT e.expense_id AS expenseId, e.group_id AS groupId, e.activity_id AS activityId, " +
            "e.description, e.amount, e.expense_date AS expenseDate, " +
            "e.creator_id AS creatorId, u.username AS creatorName, " +
            "(SELECT GROUP_CONCAT(CONCAT(pu.username, ': ', ep.paid_amount) SEPARATOR ' | ') " +
            " FROM expense_payers ep JOIN users pu ON ep.user_id = pu.user_id " +
            " WHERE ep.expense_id = e.expense_id) AS payersSummary, " +
            "(SELECT COUNT(*) FROM expense_shares es WHERE es.expense_id = e.expense_id) AS splitCount " +
            "FROM expenses e " +
            "JOIN users u ON e.creator_id = u.user_id " +
            "WHERE e.group_id = #{groupId} ORDER BY e.expense_date DESC, e.expense_id DESC")
    List<Map<String,Object>> findByGroupId(Integer groupId);

    // 直接利用队友的 v_owed 视图查询每笔账单每个人的分摊明细
    @Select("SELECT o.expense_id AS expenseId, o.user_id AS userId, u.username, s.share_type AS shareType, o.owed " +
            "FROM v_owed o JOIN expense_shares s ON o.expense_id = s.expense_id AND o.user_id = s.user_id " +
            "JOIN users u ON o.user_id = u.user_id " +
            "WHERE o.expense_id = #{expenseId}")
    List<Map<String,Object>> findOwedDetailsByExpenseId(Integer expenseId);
}
