package com.gatherhub.gatherhub_backend.controller;

import com.gatherhub.gatherhub_backend.common.Result;
import com.gatherhub.gatherhub_backend.dto.ExpenseCreateDTO;
import com.gatherhub.gatherhub_backend.mapper.ExpenseMapper;
import com.gatherhub.gatherhub_backend.service.ExpenseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    @Autowired
    private ExpenseService expenseService;

    @Autowired
    private ExpenseMapper expenseMapper;

    @PostMapping
    public Result<Integer> create(@RequestBody ExpenseCreateDTO dto) {
        return Result.success(expenseService.createExpense(dto));
    }

    @GetMapping("/group/{groupId}")
    public Result<List<Map<String,Object>>> listByGroup(@PathVariable Integer groupId) {
        return Result.success(expenseMapper.findByGroupId(groupId));
    }

    @GetMapping("/{expenseId}/splits")
    public Result<List<Map<String,Object>>> getSplits(@PathVariable Integer expenseId) {
        return Result.success(expenseMapper.findOwedDetailsByExpenseId(expenseId));
    }
}
