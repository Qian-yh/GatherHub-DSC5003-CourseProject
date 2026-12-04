package com.gatherhub.gatherhub_backend.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class ExpenseCreateDTO {
    private Integer groupId;
    private Integer activityId; // 可为空
    private String description; // 账单描述（对应expenses表的description）
    private BigDecimal amount;  // 账单总金额（对应expenses表的amount）
    private LocalDate expenseDate;
    private Integer creatorId;  // 必填：记账人userId

    private List<PayerItem> payers; // 实际付款人列表
    private List<ShareItem> shares; // 参与分摊人列表

    @Data
    public static class PayerItem {
        private Integer userId;
        private BigDecimal paidAmount;
    }

    @Data
    public static class ShareItem {
        private Integer userId;
        // 必须是小写: "equal", "fixed", "percentage", "share"
        private String shareType;
        // equal时可不传(null); fixed传具体金额; percentage传如50.00; share传份数如2.00
        private BigDecimal shareValue;
    }
}
