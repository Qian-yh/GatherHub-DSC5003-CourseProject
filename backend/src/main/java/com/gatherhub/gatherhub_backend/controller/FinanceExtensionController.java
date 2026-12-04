package com.gatherhub.gatherhub_backend.controller;

import com.gatherhub.gatherhub_backend.common.Result;
import com.gatherhub.gatherhub_backend.mapper.CollaborationMapper;
import com.gatherhub.gatherhub_backend.mapper.SettlementMapper;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class FinanceExtensionController {
    private final JdbcTemplate jdbc;
    private final CollaborationMapper collaboration;
    private final SettlementMapper settlements;

    public FinanceExtensionController(JdbcTemplate jdbc, CollaborationMapper collaboration, SettlementMapper settlements) {
        this.jdbc = jdbc;
        this.collaboration = collaboration;
        this.settlements = settlements;
    }

    private BigDecimal amount(Map<String, Object> body, String key) {
        try {
            BigDecimal value = new BigDecimal(String.valueOf(body.get(key))).setScale(2, RoundingMode.UNNECESSARY);
            if (value.signum() >= 0 && value.precision() <= 12) return value;
        } catch (NumberFormatException | ArithmeticException ignored) {
            // Report the field as invalid using the application's existing exception handler.
        }
        throw new IllegalArgumentException("金额需在 0 至 9999999999.99 之间，最多保留两位小数");
    }

    @GetMapping("/groups/{groupId}/budgets")
    public Result<List<Map<String, Object>>> budgets(@PathVariable Integer groupId) {
        return Result.success(collaboration.getCategoryBudgets(groupId));
    }

    @PutMapping("/groups/{groupId}/budget")
    public Result<String> setTotal(@PathVariable Integer groupId, @RequestBody Map<String, Object> body) {
        BigDecimal value = amount(body, "totalBudget");
        int changed = jdbc.update("UPDATE activity_groups SET total_budget=? WHERE group_id=?", value, groupId);
        if (changed == 0 && jdbc.queryForObject("SELECT COUNT(*) FROM activity_groups WHERE group_id=?", Integer.class, groupId) == 0) {
            throw new IllegalArgumentException("找不到活动空间");
        }
        return Result.success("总预算已保存");
    }

    @PostMapping("/groups/{groupId}/budgets")
    public Result<String> setCategory(@PathVariable Integer groupId, @RequestBody Map<String, Object> body) {
        String category = body.get("category") instanceof String text ? text.trim() : "";
        if (category.isEmpty() || category.codePointCount(0, category.length()) > 30) {
            throw new IllegalArgumentException("分类名称需为 1 至 30 个字符");
        }
        BigDecimal value = amount(body, "plannedAmount");
        // The supplied schema uses application-assigned budget IDs. Retry ID collisions
        // independently of category updates so a conflicting ID cannot update another group.
        for (int attempt = 0; attempt < 5; attempt++) {
            Integer existing = jdbc.queryForObject("SELECT COUNT(*) FROM budgets WHERE group_id=? AND category=?",
                    Integer.class, groupId, category);
            if (existing != null && existing > 0) {
                jdbc.update("UPDATE budgets SET planned_amount=? WHERE group_id=? AND category=?", value, groupId, category);
                return Result.success("分类预算已保存");
            }
            Integer nextId = jdbc.queryForObject("SELECT COALESCE(MAX(budget_id),0)+1 FROM budgets", Integer.class);
            try {
                jdbc.update("INSERT INTO budgets(budget_id,group_id,category,planned_amount) VALUES(?,?,?,?)",
                        nextId, groupId, category, value);
                return Result.success("分类预算已保存");
            } catch (DuplicateKeyException busy) {
                // Another writer created the same category or claimed the same next ID.
            }
        }
        throw new IllegalStateException("分类预算正在更新，请稍后再试");
    }

    @GetMapping("/settlements/group/{groupId}")
    public Result<List<Map<String, Object>>> transfers(@PathVariable Integer groupId) {
        return Result.success(settlements.findByGroupId(groupId));
    }

    @PutMapping("/groups/{groupId}/settlements/{settlementId}/confirm")
    public Result<String> confirm(@PathVariable Integer groupId, @PathVariable Integer settlementId,
                                  @RequestBody Map<String, Object> body) {
        int updated = jdbc.update("UPDATE settlements SET status='done', settled_at=NOW() " +
                        "WHERE group_id=? AND settlement_id=? AND status='pending' AND from_user_id=? AND to_user_id=? AND amount=?",
                groupId, settlementId, Integer.valueOf(String.valueOf(body.get("fromUserId"))),
                Integer.valueOf(String.valueOf(body.get("toUserId"))), amount(body, "amount"));
        if (updated == 0) throw new IllegalStateException("该笔转账已被更新，请刷新结算页面");
        return Result.success("转账已确认");
    }
}
