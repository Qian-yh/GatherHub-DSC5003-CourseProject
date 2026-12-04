package com.gatherhub.gatherhub_backend.service;

import com.gatherhub.gatherhub_backend.dto.ExpenseCreateDTO;
import com.gatherhub.gatherhub_backend.mapper.ExpenseMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;

@Service
public class ExpenseService {

    @Autowired
    private ExpenseMapper expenseMapper;

    @Transactional(rollbackFor = Exception.class)
    public Integer createExpense(ExpenseCreateDTO dto) {
        BigDecimal total = dto.getAmount();
        if (total == null || total.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("账单总金额必须大于0");
        }

        // 1. 校验付款人金额总和是否等于账单总金额
        if (dto.getPayers() == null || dto.getPayers().isEmpty()) {
            throw new RuntimeException("至少需要1名付款人");
        }
        BigDecimal paidSum = BigDecimal.ZERO;
        for (ExpenseCreateDTO.PayerItem p : dto.getPayers()) {
            paidSum = paidSum.add(p.getPaidAmount());
        }
        if (paidSum.compareTo(total) != 0) {
            throw new RuntimeException("付款总额(" + paidSum + ")与账单总金额(" + total + ")不一致！");
        }

        // 2. 校验分摊规则合法性
        List<ExpenseCreateDTO.ShareItem> shares = dto.getShares();
        if (shares == null || shares.isEmpty()) {
            throw new RuntimeException("至少需要1名分摊参与人");
        }
        validateShares(total, shares);

        // 3. 生成新ID并插入 expenses 主表
        Integer expenseId = expenseMapper.nextExpenseId();
        expenseMapper.insertExpense(expenseId, dto);

        // 4. 插入 expense_payers 表（数据库触发器会自动校验付款人是否为群成员）
        for (ExpenseCreateDTO.PayerItem p : dto.getPayers()) {
            expenseMapper.insertPayer(expenseId, p.getUserId(), p.getPaidAmount());
        }

        // 5. 插入 expense_shares 表（数据库触发器会自动校验分摊人是否为群成员）
        for (ExpenseCreateDTO.ShareItem s : shares) {
            BigDecimal val = "equal".equals(s.getShareType()) ? null : s.getShareValue();
            expenseMapper.insertShare(expenseId, s.getUserId(), s.getShareType(), val);
        }

        return expenseId;
    }

    private void validateShares(BigDecimal total, List<ExpenseCreateDTO.ShareItem> shares) {
        String type = shares.get(0).getShareType();
        if ("fixed".equals(type)) {
            BigDecimal fixedSum = BigDecimal.ZERO;
            for (ExpenseCreateDTO.ShareItem s : shares) {
                fixedSum = fixedSum.add(s.getShareValue());
            }
            if (fixedSum.compareTo(total) != 0) {
                throw new RuntimeException("指定分摊金额之和(" + fixedSum + ")不等于总金额(" + total + ")");
            }
        } else if ("percentage".equals(type)) {
            BigDecimal pctSum = BigDecimal.ZERO;
            for (ExpenseCreateDTO.ShareItem s : shares) {
                pctSum = pctSum.add(s.getShareValue());
            }
            if (pctSum.compareTo(new BigDecimal("100")) != 0) {
                throw new RuntimeException("分摊百分比之和必须等于100%");
            }
        } else if ("share".equals(type)) {
            BigDecimal weightSum = BigDecimal.ZERO;
            for (ExpenseCreateDTO.ShareItem s : shares) {
                weightSum = weightSum.add(s.getShareValue());
            }
            if (weightSum.compareTo(BigDecimal.ZERO) <= 0) {
                throw new RuntimeException("分摊总份数必须大于0");
            }
        } else if (!"equal".equals(type)) {
            throw new RuntimeException("不支持的分摊类型：" + type);
        }
    }
}
