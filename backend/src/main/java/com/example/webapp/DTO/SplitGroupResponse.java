package com.example.webapp.dto;

import com.example.webapp.model.SplitExpense;
import com.example.webapp.model.SplitGroup;
import com.example.webapp.model.SplitMember;
import com.example.webapp.model.SplitShare;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;

public class SplitGroupResponse {

    public Long id;
    public String name;
    public String description;
    public LocalDateTime createdAt;
    public BigDecimal totalBillAmount = BigDecimal.ZERO;
    public BigDecimal totalSettledAmount = BigDecimal.ZERO;
    public BigDecimal totalPendingAmount = BigDecimal.ZERO;
    public List<MemberInfo> members = new ArrayList<>();
    public List<ExpenseInfo> expenses = new ArrayList<>();
    public List<Settlement> settlements = new ArrayList<>();

    public SplitGroupResponse(SplitGroup group, List<SplitExpense> groupExpenses) {
        this.id = group.getId();
        this.name = group.getName();
        this.description = group.getDescription();
        this.createdAt = group.getCreatedAt();

        Map<Long, BigDecimal> netBalance = new LinkedHashMap<>();
        Map<Long, BigDecimal> totalPaidMap = new LinkedHashMap<>();
        Map<Long, BigDecimal> totalOwedMap = new LinkedHashMap<>();
        Map<Long, BigDecimal> pendingMap = new LinkedHashMap<>();
        Map<Long, String> memberNames = new LinkedHashMap<>();

        for (SplitMember m : group.getMembers()) {
            memberNames.put(m.getId(), m.getName());
            netBalance.put(m.getId(), BigDecimal.ZERO);
            totalPaidMap.put(m.getId(), BigDecimal.ZERO);
            totalOwedMap.put(m.getId(), BigDecimal.ZERO);
            pendingMap.put(m.getId(), BigDecimal.ZERO);
        }

        for (SplitExpense e : groupExpenses) {
            totalBillAmount = totalBillAmount.add(e.getAmount());
            netBalance.merge(e.getPaidBy().getId(), e.getAmount(), BigDecimal::add);
            totalPaidMap.merge(e.getPaidBy().getId(), e.getAmount(), BigDecimal::add);

            List<ShareInfo> shareInfos = new ArrayList<>();
            int settledCount = 0;
            BigDecimal expSettled = BigDecimal.ZERO;
            BigDecimal expPending = BigDecimal.ZERO;

            for (SplitShare s : e.getShares()) {
                boolean isPayer = s.getMember().getId().equals(e.getPaidBy().getId());
                boolean isPaid = s.getPaid() || isPayer;

                totalOwedMap.merge(s.getMember().getId(), s.getShareAmount(), BigDecimal::add);
                netBalance.merge(s.getMember().getId(), s.getShareAmount().negate(), BigDecimal::add);

                if (isPaid) {
                    settledCount++;
                    expSettled = expSettled.add(s.getShareAmount());
                    totalSettledAmount = totalSettledAmount.add(s.getShareAmount());
                    if (!isPayer) {
                        // Debtor already settled with payer
                        netBalance.merge(s.getMember().getId(), s.getShareAmount(), BigDecimal::add);
                        netBalance.merge(e.getPaidBy().getId(), s.getShareAmount().negate(), BigDecimal::add);
                    }
                } else {
                    expPending = expPending.add(s.getShareAmount());
                    totalPendingAmount = totalPendingAmount.add(s.getShareAmount());
                    pendingMap.merge(s.getMember().getId(), s.getShareAmount(), BigDecimal::add);
                }

                shareInfos.add(new ShareInfo(
                        s.getId(),
                        s.getMember().getId(),
                        s.getMember().getName(),
                        s.getMember().getAvatarColor(),
                        s.getShareAmount(),
                        isPaid,
                        s.getSettledAt(),
                        isPayer
                ));
            }

            expenses.add(new ExpenseInfo(
                    e.getId(),
                    e.getDescription(),
                    e.getAmount(),
                    e.getPaidBy().getId(),
                    e.getPaidBy().getName(),
                    e.getSplitMode(),
                    e.getCreatedAt(),
                    settledCount,
                    shareInfos.size(),
                    expSettled.setScale(2, RoundingMode.HALF_UP),
                    expPending.setScale(2, RoundingMode.HALF_UP),
                    shareInfos
            ));
        }

        for (SplitMember m : group.getMembers()) {
            BigDecimal net = netBalance.getOrDefault(m.getId(), BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal paid = totalPaidMap.getOrDefault(m.getId(), BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal owed = totalOwedMap.getOrDefault(m.getId(), BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal pending = pendingMap.getOrDefault(m.getId(), BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            String status = pending.compareTo(BigDecimal.ZERO) > 0
                    ? "PENDING"
                    : net.compareTo(BigDecimal.ZERO) > 0 ? "OWED" : "PAID";
            members.add(new MemberInfo(m.getId(), m.getName(), m.getMobileNumber(), m.getUpiId(),
                    m.getAvatarColor(), paid, owed, pending, net, status));
        }

        this.totalBillAmount = totalBillAmount.setScale(2, RoundingMode.HALF_UP);
        this.totalSettledAmount = totalSettledAmount.setScale(2, RoundingMode.HALF_UP);
        this.totalPendingAmount = totalPendingAmount.setScale(2, RoundingMode.HALF_UP);
        this.settlements = simplifyDebts(netBalance, memberNames);
    }

    private List<Settlement> simplifyDebts(Map<Long, BigDecimal> netBalance, Map<Long, String> names) {
        List<Settlement> result = new ArrayList<>();
        List<Map.Entry<Long, BigDecimal>> debtors = new ArrayList<>();
        List<Map.Entry<Long, BigDecimal>> creditorsList = new ArrayList<>();

        for (Map.Entry<Long, BigDecimal> entry : netBalance.entrySet()) {
            int cmp = entry.getValue().setScale(2, RoundingMode.HALF_UP).compareTo(BigDecimal.ZERO);
            if (cmp < 0) debtors.add(entry);
            else if (cmp > 0) creditorsList.add(entry);
        }

        debtors.sort(Comparator.comparing(Map.Entry::getValue));
        creditorsList.sort((a, b) -> b.getValue().compareTo(a.getValue()));

        int i = 0, j = 0;
        BigDecimal[] debtorAmounts = debtors.stream().map(e -> e.getValue().negate()).toArray(BigDecimal[]::new);
        BigDecimal[] creditorAmounts = creditorsList.stream().map(Map.Entry::getValue).toArray(BigDecimal[]::new);

        while (i < debtors.size() && j < creditorsList.size()) {
            BigDecimal owe = debtorAmounts[i];
            BigDecimal owed = creditorAmounts[j];
            BigDecimal settled = owe.min(owed);

            if (settled.compareTo(BigDecimal.valueOf(0.01)) >= 0) {
                result.add(new Settlement(
                        debtors.get(i).getKey(), names.get(debtors.get(i).getKey()),
                        creditorsList.get(j).getKey(), names.get(creditorsList.get(j).getKey()),
                        settled.setScale(2, RoundingMode.HALF_UP)
                ));
            }

            debtorAmounts[i] = owe.subtract(settled);
            creditorAmounts[j] = owed.subtract(settled);

            if (debtorAmounts[i].compareTo(BigDecimal.valueOf(0.01)) < 0) i++;
            if (creditorAmounts[j].compareTo(BigDecimal.valueOf(0.01)) < 0) j++;
        }

        return result;
    }

    public static class MemberInfo {
        public Long id;
        public String name;
        public String mobileNumber;
        public String upiId;
        public String avatarColor;
        public BigDecimal totalPaid;
        public BigDecimal totalOwed;
        public BigDecimal pendingAmount;
        public BigDecimal netBalance;
        public String status;

        public MemberInfo(Long id, String name, String mobileNumber, String upiId, String avatarColor,
                          BigDecimal totalPaid, BigDecimal totalOwed, BigDecimal pendingAmount,
                          BigDecimal netBalance, String status) {
            this.id = id;
            this.name = name;
            this.mobileNumber = mobileNumber;
            this.upiId = upiId;
            this.avatarColor = avatarColor;
            this.totalPaid = totalPaid;
            this.totalOwed = totalOwed;
            this.pendingAmount = pendingAmount;
            this.netBalance = netBalance;
            this.status = status;
        }
    }

    public static class ShareInfo {
        public Long id;
        public Long memberId;
        public String memberName;
        public String avatarColor;
        public BigDecimal amount;
        public boolean paid;
        public LocalDateTime settledAt;
        public boolean isPayer;

        public ShareInfo(Long id, Long memberId, String memberName, String avatarColor,
                         BigDecimal amount, boolean paid, LocalDateTime settledAt, boolean isPayer) {
            this.id = id;
            this.memberId = memberId;
            this.memberName = memberName;
            this.avatarColor = avatarColor;
            this.amount = amount;
            this.paid = paid;
            this.settledAt = settledAt;
            this.isPayer = isPayer;
        }
    }

    public static class ExpenseInfo {
        public Long id;
        public String description;
        public BigDecimal amount;
        public Long paidByMemberId;
        public String paidByName;
        public String splitMode;
        public LocalDateTime createdAt;
        public int settledCount;
        public int totalParticipants;
        public BigDecimal settledAmount;
        public BigDecimal pendingAmount;
        public List<ShareInfo> shares;

        public ExpenseInfo(Long id, String description, BigDecimal amount,
                           Long paidByMemberId, String paidByName, String splitMode,
                           LocalDateTime createdAt, int settledCount, int totalParticipants,
                           BigDecimal settledAmount, BigDecimal pendingAmount, List<ShareInfo> shares) {
            this.id = id;
            this.description = description;
            this.amount = amount;
            this.paidByMemberId = paidByMemberId;
            this.paidByName = paidByName;
            this.splitMode = splitMode;
            this.createdAt = createdAt;
            this.settledCount = settledCount;
            this.totalParticipants = totalParticipants;
            this.settledAmount = settledAmount;
            this.pendingAmount = pendingAmount;
            this.shares = shares;
        }
    }

    public static class Settlement {
        public Long fromMemberId;
        public String fromName;
        public Long toMemberId;
        public String toName;
        public BigDecimal amount;

        public Settlement(Long fromMemberId, String fromName, Long toMemberId, String toName, BigDecimal amount) {
            this.fromMemberId = fromMemberId;
            this.fromName = fromName;
            this.toMemberId = toMemberId;
            this.toName = toName;
            this.amount = amount;
        }
    }
}
