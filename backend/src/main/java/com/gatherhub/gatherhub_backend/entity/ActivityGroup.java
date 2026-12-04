package com.gatherhub.gatherhub_backend.entity;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ActivityGroup {
    private Integer groupId;
    private String name;
    private String type; // 如 travel, party
    private LocalDate startDate;
    private LocalDate endDate;
    private BigDecimal totalBudget;
    private Integer creatorId;
}
