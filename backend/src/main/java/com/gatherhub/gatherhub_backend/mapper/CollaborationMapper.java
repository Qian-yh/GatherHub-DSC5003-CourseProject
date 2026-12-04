package com.gatherhub.gatherhub_backend.mapper;

import org.apache.ibatis.annotations.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Mapper
public interface CollaborationMapper {

    // --- 行程 Timeline ---
    @Select("SELECT COALESCE(MAX(activity_id), 0) + 1 FROM activities")
    Integer nextActivityId();

    @Insert("INSERT INTO activities(activity_id, group_id, title, type, start_time, end_time, location, status) " +
            "VALUES(#{activityId}, #{groupId}, #{title}, #{type}, #{startTime}, #{endTime}, #{location}, 'planned')")
    void insertActivity(Map<String, Object> params);

    @Select("SELECT a.activity_id AS activityId, a.group_id AS groupId, a.title, a.type, " +
            "a.start_time AS startTime, a.end_time AS endTime, a.location, a.status, " +
            "COUNT(p.user_id) AS joinedCount " +
            "FROM activities a LEFT JOIN activity_participants p ON a.activity_id = p.activity_id AND p.status = 'joined' " +
            "WHERE a.group_id = #{groupId} GROUP BY a.activity_id ORDER BY a.start_time ASC")
    List<Map<String,Object>> findActivitiesByGroup(Integer groupId);

    // --- 候选方案与 1~5 分投票（直接查队友建好的 v_candidate_score 视图） ---
    @Select("SELECT COALESCE(MAX(candidate_id), 0) + 1 FROM candidates")
    Integer nextCandidateId();

    @Insert("INSERT INTO candidates(candidate_id, activity_id, title, description, submitter_id, status) " +
            "VALUES(#{candidateId}, #{activityId}, #{title}, #{description}, #{submitterId}, 'open')")
    void insertCandidate(Map<String, Object> params);

    @Select("SELECT c.candidate_id AS candidateId, c.activity_id AS activityId, c.title, c.description, c.status, " +
            "COALESCE(v.votes, 0) AS voteCount, COALESCE(v.avg_score, 0) AS avgScore " +
            "FROM candidates c LEFT JOIN v_candidate_score v ON c.candidate_id = v.candidate_id " +
            "WHERE c.activity_id = #{activityId} ORDER BY avgScore DESC")
    List<Map<String,Object>> findCandidatesByActivity(Integer activityId);

    @Select("SELECT COALESCE(MAX(vote_id), 0) + 1 FROM votes")
    Integer nextVoteId();

    @Insert("INSERT INTO votes(vote_id, candidate_id, user_id, vote_value, comment, created_at) " +
            "VALUES(#{voteId}, #{candidateId}, #{userId}, #{voteValue}, #{comment}, NOW())")
    void insertVote(@Param("voteId") Integer voteId, @Param("candidateId") Integer candidateId,
                    @Param("userId") Integer userId, @Param("voteValue") Integer voteValue,
                    @Param("comment") String comment);

    // --- 预订管理 Booking ---
    @Select("SELECT COALESCE(MAX(booking_id), 0) + 1 FROM bookings")
    Integer nextBookingId();

    @Insert("INSERT INTO bookings(booking_id, group_id, activity_id, type, provider, total_cost, status) " +
            "VALUES(#{bookingId}, #{groupId}, #{activityId}, #{type}, #{provider}, #{totalCost}, 'pending')")
    void insertBooking(Map<String, Object> params);

    @Select("SELECT booking_id AS bookingId, group_id AS groupId, activity_id AS activityId, " +
            "type, provider, total_cost AS totalCost, status FROM bookings WHERE group_id = #{groupId}")
    List<Map<String,Object>> findBookingsByGroup(Integer groupId);

    @Update("UPDATE bookings SET status = #{status} WHERE booking_id = #{bookingId}")
    void updateBookingStatus(@Param("bookingId") Integer bookingId, @Param("status") String status);

    // --- 预算看板 Dashboard（复用队友 Q9 查询） ---
    @Select("SELECT t.groupId, t.name, t.totalBudget, t.planned, t.booked, t.paid, " +
            "(t.totalBudget - t.paid) AS remaining " +
            "FROM (" +
            "  SELECT g.group_id AS groupId, g.name, COALESCE(g.total_budget, 0) AS totalBudget, " +
            "  COALESCE((SELECT SUM(b.planned_amount) FROM budgets b WHERE b.group_id = g.group_id), 0) AS planned, " +
            "  COALESCE((SELECT SUM(k.total_cost) FROM bookings k WHERE k.group_id = g.group_id AND k.status <> 'cancelled'), 0) AS booked, " +
            "  COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.group_id = g.group_id), 0) AS paid " +
            "  FROM activity_groups g WHERE g.group_id = #{groupId}" +
            ") t")
    Map<String, Object> getGroupBudgetDashboard(Integer groupId);

    @Select("SELECT budget_id AS budgetId, category, planned_amount AS plannedAmount " +
            "FROM budgets WHERE group_id = #{groupId} ORDER BY planned_amount DESC")
    List<Map<String,Object>> getCategoryBudgets(Integer groupId);
}