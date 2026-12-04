package com.gatherhub.gatherhub_backend.mapper;

import org.apache.ibatis.annotations.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Mapper
public interface SettlementMapper {

    // 直接复用队友建好的 v_balance 视图，并叠加已完成(done)的结算记录
    @Select("SELECT b.user_id AS userId, u.username, " +
            "ROUND(b.total_paid, 2) AS totalPaid, " +
            "ROUND(b.total_owed, 2) AS totalOwed, " +
            "ROUND(b.balance, 2) AS rawBalance, " +
            "COALESCE((SELECT SUM(amount) FROM settlements WHERE group_id = #{groupId} AND from_user_id = b.user_id AND status = 'done'), 0) AS settledOut, " +
            "COALESCE((SELECT SUM(amount) FROM settlements WHERE group_id = #{groupId} AND to_user_id = b.user_id AND status = 'done'), 0) AS settledIn " +
            "FROM v_balance b JOIN users u ON b.user_id = u.user_id " +
            "WHERE b.group_id = #{groupId} ORDER BY rawBalance DESC")
    List<Map<String,Object>> getMemberBalanceSummary(Integer groupId);

    @Select("SELECT COALESCE(MAX(settlement_id), 0) + 1 FROM settlements")
    Integer nextSettlementId();

    @Delete("DELETE FROM settlements WHERE group_id = #{groupId} AND status = 'pending'")
    void deletePendingSettlements(Integer groupId);

    @Insert("INSERT INTO settlements(settlement_id, group_id, from_user_id, to_user_id, amount, status, settled_at) " +
            "VALUES(#{settlementId}, #{groupId}, #{fromUserId}, #{toUserId}, #{amount}, 'pending', NULL)")
    void insertSettlement(@Param("settlementId") Integer settlementId, @Param("groupId") Integer groupId,
                          @Param("fromUserId") Integer fromUserId, @Param("toUserId") Integer toUserId,
                          @Param("amount") BigDecimal amount);

    @Select("SELECT s.settlement_id AS settlementId, s.group_id AS groupId, " +
            "s.from_user_id AS fromUserId, u1.username AS fromUsername, " +
            "s.to_user_id AS toUserId, u2.username AS toUsername, " +
            "s.amount, s.status, s.settled_at AS settledAt " +
            "FROM settlements s " +
            "JOIN users u1 ON s.from_user_id = u1.user_id " +
            "JOIN users u2 ON s.to_user_id = u2.user_id " +
            "WHERE s.group_id = #{groupId} ORDER BY s.status DESC, s.amount DESC")
    List<Map<String,Object>> findByGroupId(Integer groupId);

    @Update("UPDATE settlements SET status = 'done', settled_at = NOW() WHERE settlement_id = #{settlementId}")
    void markAsDone(Integer settlementId);
}
