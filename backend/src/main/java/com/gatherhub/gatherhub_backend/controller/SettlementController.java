package com.gatherhub.gatherhub_backend.controller;

import com.gatherhub.gatherhub_backend.common.Result;
import com.gatherhub.gatherhub_backend.mapper.SettlementMapper;
import com.gatherhub.gatherhub_backend.service.SettlementService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/settlements")
public class SettlementController {

    @Autowired
    private SettlementService settlementService;

    @Autowired
    private SettlementMapper settlementMapper;

    // 1. 查看群组内每个人的净余额汇总
    @GetMapping("/group/{groupId}/summary")
    public Result<List<Map<String,Object>>> summary(@PathVariable Integer groupId) {
        return Result.success(settlementMapper.getMemberBalanceSummary(groupId));
    }

    // 2. 一键生成最简转账方案
    @PostMapping("/group/{groupId}/generate")
    public Result<List<Map<String,Object>>> generate(@PathVariable Integer groupId) {
        return Result.success(settlementService.generateSimplifiedSettlements(groupId));
    }

    // 3. 确认某笔转账已完成（状态变为 'done'）
    @PutMapping("/{settlementId}/confirm")
    public Result<String> confirm(@PathVariable Integer settlementId) {
        settlementMapper.markAsDone(settlementId);
        return Result.success("已标记为结清");
    }
}
