package com.gatherhub.gatherhub_backend.controller;

import com.gatherhub.gatherhub_backend.common.Result;
import java.util.List;
import java.util.Map;
import org.springframework.context.ApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

// Optional companion to the group's Spring controllers. Uses the supplied schema.
@RestController
@RequestMapping("/api")
public class CollaborationExtensionController {
    private final JdbcTemplate db;
    private final ApplicationContext context;

    public CollaborationExtensionController(JdbcTemplate db, ApplicationContext context) {
        this.db = db;
        this.context = context;
    }

    @GetMapping("/extensions/capabilities")
    public Result<Map<String, Boolean>> capabilities() {
        return Result.success(Map.of("participants", true, "finance", context.containsBean("financeExtensionController")));
    }

    @GetMapping("/activities/{id}/participants")
    public Result<List<Map<String, Object>>> activityParticipants(@PathVariable("id") int id) {
        return Result.success(db.queryForList("""
                SELECT p.user_id AS userId, u.username, p.status FROM activity_participants p
                JOIN users u ON u.user_id = p.user_id WHERE p.activity_id = ? ORDER BY u.user_id
                """, id));
    }

    @GetMapping("/bookings/{id}/participants")
    public Result<List<Map<String, Object>>> bookingParticipants(@PathVariable("id") int id) {
        return Result.success(db.queryForList("""
                SELECT p.user_id AS userId, u.username, p.status FROM booking_participants p
                JOIN users u ON u.user_id = p.user_id WHERE p.booking_id = ? ORDER BY u.user_id
                """, id));
    }

    public record Participant(Integer userId, String status) {}

    private static void validate(Participant participant) {
        if (participant == null || participant.userId() == null
                || !("joined".equals(participant.status()) || "pending".equals(participant.status()))) {
            throw new IllegalArgumentException("请选择成员和有效的参与状态");
        }
    }

    @PutMapping("/activities/{id}/participants")
    public Result<String> setActivityParticipant(@PathVariable("id") int id, @RequestBody Participant p) {
        validate(p);
        Integer member = db.queryForObject("""
                SELECT COUNT(*) FROM activities a JOIN group_members m ON a.group_id = m.group_id
                WHERE a.activity_id = ? AND m.user_id = ?
                """, Integer.class, id, p.userId());
        if (member == null || member == 0) throw new IllegalArgumentException("成员不属于该行程空间");
        db.update("""
                INSERT INTO activity_participants (activity_id, user_id, status) VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE status = ?
                """, id, p.userId(), p.status(), p.status());
        return Result.success("参与状态已更新");
    }

    @PutMapping("/bookings/{id}/participants")
    public Result<String> setBookingParticipant(@PathVariable("id") int id, @RequestBody Participant p) {
        validate(p);
        Integer member = db.queryForObject("""
                SELECT COUNT(*) FROM bookings b JOIN group_members m ON b.group_id = m.group_id
                WHERE b.booking_id = ? AND m.user_id = ?
                """, Integer.class, id, p.userId());
        if (member == null || member == 0) throw new IllegalArgumentException("成员不属于该预订空间");
        db.update("""
                INSERT INTO booking_participants (booking_id, user_id, status) VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE status = ?
                """, id, p.userId(), p.status(), p.status());
        return Result.success("参与状态已更新");
    }

    @GetMapping("/candidates/{id}/votes")
    public Result<List<Map<String, Object>>> votes(@PathVariable("id") int id) {
        return Result.success(db.queryForList("""
                SELECT v.user_id AS userId, u.username, v.vote_value AS voteValue,
                       v.comment, v.created_at AS createdAt FROM votes v
                JOIN users u ON v.user_id = u.user_id WHERE v.candidate_id = ?
                ORDER BY v.created_at DESC, v.vote_id DESC
                """, id));
    }
}
