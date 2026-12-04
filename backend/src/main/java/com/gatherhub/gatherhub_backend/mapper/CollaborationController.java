package com.gatherhub.gatherhub_backend.mapper;

import com.gatherhub.gatherhub_backend.common.Result;
import com.gatherhub.gatherhub_backend.mapper.CollaborationMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CollaborationController {

    @Autowired
    private CollaborationMapper mapper;

    // 行程列表 & 新增行程
    @GetMapping("/groups/{groupId}/activities")
    public Result<List<Map<String,Object>>> getActivities(@PathVariable Integer groupId) {
        return Result.success(mapper.findActivitiesByGroup(groupId));
    }

    @PostMapping("/activities")
    public Result<Map<String,Object>> createActivity(@RequestBody Map<String, Object> body) {
        body.put("activityId", mapper.nextActivityId());
        mapper.insertActivity(body);
        return Result.success(body);
    }

    // 候选列表 & 提交候选 & 1~5分投票
    @GetMapping("/activities/{activityId}/candidates")
    public Result<List<Map<String,Object>>> getCandidates(@PathVariable Integer activityId) {
        return Result.success(mapper.findCandidatesByActivity(activityId));
    }

    @PostMapping("/candidates")
    public Result<Map<String,Object>> createCandidate(@RequestBody Map<String, Object> body) {
        body.put("candidateId", mapper.nextCandidateId());
        mapper.insertCandidate(body);
        return Result.success(body);
    }

    @PostMapping("/candidates/{candidateId}/vote")
    public Result<String> vote(@PathVariable Integer candidateId, @RequestBody Map<String, Object> body) {
        Integer userId = Integer.valueOf(body.get("userId").toString());
        Integer voteValue = Integer.valueOf(body.get("voteValue").toString()); // 1~5分
        String comment = body.get("comment") != null ? body.get("comment").toString() : null;
        mapper.insertVote(mapper.nextVoteId(), candidateId, userId, voteValue, comment);
        return Result.success("投票成功");
    }

    // 预订列表 & 新增预订 & 更新状态
    @GetMapping("/groups/{groupId}/bookings")
    public Result<List<Map<String,Object>>> getBookings(@PathVariable Integer groupId) {
        return Result.success(mapper.findBookingsByGroup(groupId));
    }

    @PostMapping("/bookings")
    public Result<Map<String,Object>> createBooking(@RequestBody Map<String, Object> body) {
        body.put("bookingId", mapper.nextBookingId());
        mapper.insertBooking(body);
        return Result.success(body);
    }

    @PutMapping("/bookings/{bookingId}/status")
    public Result<String> updateBookingStatus(@PathVariable Integer bookingId, @RequestBody Map<String, String> body) {
        mapper.updateBookingStatus(bookingId, body.get("status")); // pending / confirmed / cancelled
        return Result.success("预订状态已更新");
    }

    // 仪表盘预算汇总
    @GetMapping("/groups/{groupId}/dashboard")
    public Result<Map<String,Object>> getDashboard(@PathVariable Integer groupId) {
        Map<String, Object> dashboard = mapper.getGroupBudgetDashboard(groupId);
        if (dashboard != null) {
            dashboard.put("categoryBudgets", mapper.getCategoryBudgets(groupId));
        }
        return Result.success(dashboard);
    }
}
