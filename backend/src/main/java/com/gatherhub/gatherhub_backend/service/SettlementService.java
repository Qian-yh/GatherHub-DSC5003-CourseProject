package com.gatherhub.gatherhub_backend.service;

import com.gatherhub.gatherhub_backend.mapper.SettlementMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class SettlementService {

    @Autowired
    private SettlementMapper settlementMapper;

    private static class Node {
        Integer userId;
        BigDecimal amount;
        Node(Integer userId, BigDecimal amount) {
            this.userId = userId;
            this.amount = amount;
        }
    }

    @Transactional(rollbackFor = Exception.class)
    public List<Map<String,Object>> generateSimplifiedSettlements(Integer groupId) {
        List<Map<String,Object>> summaryList = settlementMapper.getMemberBalanceSummary(groupId);

        PriorityQueue<Node> creditors = new PriorityQueue<>((a, b) -> b.amount.compareTo(a.amount));
        PriorityQueue<Node> debtors = new PriorityQueue<>((a, b) -> b.amount.compareTo(a.amount));

        for (Map<String, Object> row : summaryList) {
            Integer userId = Integer.valueOf(row.get("userId").toString());
            BigDecimal rawBalance = new BigDecimal(row.get("rawBalance").toString());
            BigDecimal settledOut = new BigDecimal(row.get("settledOut").toString());
            BigDecimal settledIn = new BigDecimal(row.get("settledIn").toString());

            // 剩余待结算净额 = 原始盈亏 + 已转出平账 - 已收到平账
            BigDecimal net = rawBalance.add(settledOut).subtract(settledIn).setScale(2, RoundingMode.HALF_UP);

            if (net.compareTo(new BigDecimal("0.01")) >= 0) {
                creditors.offer(new Node(userId, net));
            } else if (net.compareTo(new BigDecimal("-0.01")) <= 0) {
                debtors.offer(new Node(userId, net.abs()));
            }
        }

        // 清除旧的 pending 结算单，重新生成最简方案
        settlementMapper.deletePendingSettlements(groupId);

        while (!creditors.isEmpty() && !debtors.isEmpty()) {
            Node creditor = creditors.poll();
            Node debtor = debtors.poll();

            BigDecimal transfer = creditor.amount.min(debtor.amount);
            Integer nextId = settlementMapper.nextSettlementId();
            settlementMapper.insertSettlement(nextId, groupId, debtor.userId, creditor.userId, transfer);

            BigDecimal remCreditor = creditor.amount.subtract(transfer);
            BigDecimal remDebtor = debtor.amount.subtract(transfer);

            if (remCreditor.compareTo(new BigDecimal("0.01")) >= 0) {
                creditors.offer(new Node(creditor.userId, remCreditor));
            }
            if (remDebtor.compareTo(new BigDecimal("0.01")) >= 0) {
                debtors.offer(new Node(debtor.userId, remDebtor));
            }
        }

        return settlementMapper.findByGroupId(groupId);
    }
}
