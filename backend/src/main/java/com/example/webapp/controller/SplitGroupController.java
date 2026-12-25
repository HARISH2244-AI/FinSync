package com.example.webapp.controller;

import com.example.webapp.dto.SplitExpenseRequest;
import com.example.webapp.dto.SplitGroupRequest;
import com.example.webapp.dto.SplitGroupResponse;
import com.example.webapp.dto.SplitShareInput;
import com.example.webapp.model.*;
import com.example.webapp.repository.SplitExpenseRepository;
import com.example.webapp.repository.SplitGroupRepository;
import com.example.webapp.repository.SplitMemberRepository;
import com.example.webapp.repository.TransactionRepository;
import com.example.webapp.service.NotificationService;
import com.example.webapp.service.ReferenceIdGenerator;
import com.example.webapp.util.CurrentUserProvider;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/split-groups")
public class SplitGroupController {

    private static final String[] AVATAR_COLORS = {
            "#6C3BF5", "#0EA5E9", "#EC4899", "#10B981", "#F59E0B", "#6366F1", "#EF4444", "#14B8A6"
    };

    private final SplitGroupRepository splitGroupRepository;
    private final SplitMemberRepository splitMemberRepository;
    private final SplitExpenseRepository splitExpenseRepository;
    private final TransactionRepository transactionRepository;
    private final CurrentUserProvider currentUserProvider;
    private final NotificationService notificationService;

    public SplitGroupController(SplitGroupRepository splitGroupRepository,
                                SplitMemberRepository splitMemberRepository,
                                SplitExpenseRepository splitExpenseRepository,
                                TransactionRepository transactionRepository,
                                CurrentUserProvider currentUserProvider,
                                NotificationService notificationService) {
        this.splitGroupRepository = splitGroupRepository;
        this.splitMemberRepository = splitMemberRepository;
        this.splitExpenseRepository = splitExpenseRepository;
        this.transactionRepository = transactionRepository;
        this.currentUserProvider = currentUserProvider;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<SplitGroupResponse> getAll(Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return splitGroupRepository.findByOwner(user).stream()
                .map(g -> new SplitGroupResponse(g, splitExpenseRepository.findByGroupOrderByCreatedAtDesc(g)))
                .toList();
    }

    @GetMapping("/{id}")
    public ResponseEntity<SplitGroupResponse> getOne(@PathVariable Long id, Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return splitGroupRepository.findByIdAndOwner(id, user)
                .map(g -> ResponseEntity.ok(new SplitGroupResponse(g, splitExpenseRepository.findByGroupOrderByCreatedAtDesc(g))))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<SplitGroupResponse> create(@Valid @RequestBody SplitGroupRequest request,
                                                     Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);

        SplitGroup group = new SplitGroup();
        group.setOwner(user);
        group.setName(request.getName().trim());
        group.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        SplitGroup savedGroup = splitGroupRepository.save(group);

        int idx = 0;
        for (String memberName : request.getMemberNames()) {
            if (memberName == null || memberName.isBlank()) continue;
            SplitMember member = new SplitMember();
            member.setGroup(savedGroup);
            member.setName(memberName.trim());
            member.setAvatarColor(AVATAR_COLORS[idx % AVATAR_COLORS.length]);
            SplitMember savedMember = splitMemberRepository.save(member);
            savedGroup.getMembers().add(savedMember);
            idx++;
        }

        return ResponseEntity.ok(new SplitGroupResponse(savedGroup, List.of()));
    }

    @PostMapping("/{groupId}/members")
    public ResponseEntity<?> addMember(@PathVariable Long groupId,
                                       @RequestBody Map<String, String> body,
                                       Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        SplitGroup group = splitGroupRepository.findByIdAndOwner(groupId, user).orElse(null);
        if (group == null) return ResponseEntity.notFound().build();

        String name = body.getOrDefault("name", "").trim();
        if (name.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Member name is required."));
        }

        List<SplitMember> existing = splitMemberRepository.findByGroup(group);
        SplitMember member = new SplitMember();
        member.setGroup(group);
        member.setName(name);
        member.setMobileNumber(ReferenceIdGenerator.normalizeMobile(body.get("mobileNumber")));
        member.setUpiId(body.get("upiId") != null && !body.get("upiId").isBlank() ? body.get("upiId").trim() : null);
        member.setAvatarColor(AVATAR_COLORS[existing.size() % AVATAR_COLORS.length]);
        SplitMember savedMember = splitMemberRepository.save(member);
        group.getMembers().add(savedMember);

        return ResponseEntity.ok(new SplitGroupResponse(group, splitExpenseRepository.findByGroupOrderByCreatedAtDesc(group)));
    }

    @PostMapping("/{groupId}/expenses")
    public ResponseEntity<?> addExpense(@PathVariable Long groupId,
                                        @Valid @RequestBody SplitExpenseRequest request,
                                        Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        SplitGroup group = splitGroupRepository.findByIdAndOwner(groupId, user).orElse(null);
        if (group == null) return ResponseEntity.notFound().build();

        SplitMember paidBy = splitMemberRepository.findByIdAndGroup(request.getPaidByMemberId(), group).orElse(null);
        if (paidBy == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid paid-by member for this group."));
        }

        List<SplitMember> allMembers = splitMemberRepository.findByGroup(group);
        if (allMembers.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Group has no members."));
        }

        boolean isCustom = (request.getShares() != null && !request.getShares().isEmpty())
                || "CUSTOM".equalsIgnoreCase(request.getSplitMode());

        SplitExpense expense = new SplitExpense();
        expense.setGroup(group);
        expense.setPaidBy(paidBy);
        expense.setDescription(request.getDescription().trim());
        expense.setAmount(request.getAmount());
        expense.setSplitMode(isCustom ? "CUSTOM" : "EQUAL");

        if (request.getShares() != null && !request.getShares().isEmpty()) {
            BigDecimal sum = request.getShares().stream()
                    .map(SplitShareInput::getShareAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            if (sum.subtract(request.getAmount()).abs().compareTo(BigDecimal.valueOf(0.05)) > 0) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Custom shares must add up to ₹" + request.getAmount().toPlainString() + "."));
            }

            for (SplitShareInput shareInput : request.getShares()) {
                if (shareInput.getShareAmount().compareTo(BigDecimal.ZERO) <= 0) continue;
                SplitMember member = splitMemberRepository.findByIdAndGroup(shareInput.getMemberId(), group).orElse(null);
                if (member == null) {
                    return ResponseEntity.badRequest().body(Map.of("message", "Invalid member in shares."));
                }

                SplitShare share = new SplitShare();
                share.setExpense(expense);
                share.setMember(member);
                share.setShareAmount(shareInput.getShareAmount().setScale(2, RoundingMode.HALF_UP));
                boolean isPayer = member.getId().equals(paidBy.getId());
                share.setPaid(isPayer);
                if (isPayer) share.setSettledAt(LocalDateTime.now());
                expense.getShares().add(share);
            }
        } else {
            List<SplitMember> participants = allMembers;
            if (request.getParticipantMemberIds() != null && !request.getParticipantMemberIds().isEmpty()) {
                participants = allMembers.stream()
                        .filter(m -> request.getParticipantMemberIds().contains(m.getId()))
                        .toList();
            }
            if (participants.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Select at least one participant."));
            }

            BigDecimal count = BigDecimal.valueOf(participants.size());
            BigDecimal equalShare = request.getAmount().divide(count, 2, RoundingMode.DOWN);
            BigDecimal remainder = request.getAmount().subtract(equalShare.multiply(count));

            for (int i = 0; i < participants.size(); i++) {
                SplitMember member = participants.get(i);
                BigDecimal amountForMember = (i == 0) ? equalShare.add(remainder) : equalShare;

                SplitShare share = new SplitShare();
                share.setExpense(expense);
                share.setMember(member);
                share.setShareAmount(amountForMember);
                boolean isPayer = member.getId().equals(paidBy.getId());
                share.setPaid(isPayer);
                if (isPayer) share.setSettledAt(LocalDateTime.now());
                expense.getShares().add(share);
            }
        }

        splitExpenseRepository.save(expense);

        notificationService.notify(
                user,
                NotificationType.SPLIT_CREATED,
                "Split bill created",
                "\"" + expense.getDescription() + "\" (₹" + expense.getAmount().toPlainString() + ") split among " + expense.getShares().size() + " members in " + group.getName() + ".",
                expense.getAmount(),
                null
        );

        SplitGroup reloaded = splitGroupRepository.findById(groupId).orElseThrow();
        return ResponseEntity.ok(new SplitGroupResponse(reloaded, splitExpenseRepository.findByGroupOrderByCreatedAtDesc(reloaded)));
    }

    @PostMapping("/{groupId}/expenses/{expenseId}/shares/{shareId}/settle")
    public ResponseEntity<?> settleShare(@PathVariable Long groupId,
                                         @PathVariable Long expenseId,
                                         @PathVariable Long shareId,
                                         Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        SplitGroup group = splitGroupRepository.findByIdAndOwner(groupId, user).orElse(null);
        if (group == null) return ResponseEntity.notFound().build();

        SplitExpense expense = splitExpenseRepository.findById(expenseId)
                .filter(e -> e.getGroup().getId().equals(group.getId()))
                .orElse(null);
        if (expense == null) return ResponseEntity.notFound().build();

        SplitShare share = expense.getShares().stream()
                .filter(s -> s.getId().equals(shareId))
                .findFirst()
                .orElse(null);
        if (share == null) return ResponseEntity.notFound().build();

        if (!share.getPaid()) {
            share.setPaid(true);
            share.setSettledAt(LocalDateTime.now());
            splitExpenseRepository.save(expense);

            String refId = ReferenceIdGenerator.next("FSN-SPL");
            Transaction tx = new Transaction();
            tx.setUser(user);
            tx.setAmount(share.getShareAmount());
            tx.setType(TransactionType.INCOME);
            tx.setCategory("Split Payment");
            tx.setDescription(share.getMember().getName() + " settled \"" + expense.getDescription() + "\" (" + group.getName() + ")");
            tx.setDate(LocalDate.now());
            tx.setReferenceId(refId);
            tx.setPaymentMethod("SPLIT");
            tx.setStatus("SUCCESS");
            tx.setCounterparty(share.getMember().getName());
            transactionRepository.save(tx);

            notificationService.notify(
                    user,
                    NotificationType.SPLIT_SETTLED,
                    "Split payment settled",
                    share.getMember().getName() + " settled ₹" + share.getShareAmount().toPlainString() + " for \"" + expense.getDescription() + "\".",
                    share.getShareAmount(),
                    refId
            );
        }

        SplitGroup reloaded = splitGroupRepository.findById(groupId).orElseThrow();
        return ResponseEntity.ok(new SplitGroupResponse(reloaded, splitExpenseRepository.findByGroupOrderByCreatedAtDesc(reloaded)));
    }

    @PostMapping("/{groupId}/expenses/{expenseId}/shares/{shareId}/remind")
    public ResponseEntity<?> sendReminder(@PathVariable Long groupId,
                                          @PathVariable Long expenseId,
                                          @PathVariable Long shareId,
                                          Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        SplitGroup group = splitGroupRepository.findByIdAndOwner(groupId, user).orElse(null);
        if (group == null) return ResponseEntity.notFound().build();

        SplitExpense expense = splitExpenseRepository.findById(expenseId)
                .filter(e -> e.getGroup().getId().equals(group.getId()))
                .orElse(null);
        if (expense == null) return ResponseEntity.notFound().build();

        SplitShare share = expense.getShares().stream()
                .filter(s -> s.getId().equals(shareId))
                .findFirst()
                .orElse(null);
        if (share == null) return ResponseEntity.notFound().build();

        notificationService.notify(
                user,
                NotificationType.SPLIT_REMINDER,
                "Split payment reminder logged",
                "Reminder sent for " + share.getMember().getName() + " to pay ₹" + share.getShareAmount().toPlainString() + " towards \"" + expense.getDescription() + "\" (" + group.getName() + ").",
                share.getShareAmount(),
                null
        );

        return ResponseEntity.ok(Map.of(
                "message", "Reminder recorded for " + share.getMember().getName() + " (₹" + share.getShareAmount().toPlainString() + ")."
        ));
    }

    @DeleteMapping("/{groupId}/expenses/{expenseId}")
    public ResponseEntity<?> deleteExpense(@PathVariable Long groupId,
                                           @PathVariable Long expenseId,
                                           Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        SplitGroup group = splitGroupRepository.findByIdAndOwner(groupId, user).orElse(null);
        if (group == null) return ResponseEntity.notFound().build();

        return splitExpenseRepository.findById(expenseId)
                .filter(e -> e.getGroup().getId().equals(group.getId()))
                .map(e -> {
                    splitExpenseRepository.delete(e);
                    SplitGroup reloaded = splitGroupRepository.findById(groupId).orElseThrow();
                    return ResponseEntity.ok(new SplitGroupResponse(reloaded, splitExpenseRepository.findByGroupOrderByCreatedAtDesc(reloaded)));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return splitGroupRepository.findByIdAndOwner(id, user)
                .map(g -> {
                    splitGroupRepository.delete(g);
                    return ResponseEntity.noContent().<Void>build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
