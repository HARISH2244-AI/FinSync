package com.example.webapp.controller;

import com.example.webapp.dto.NotificationResponse;
import com.example.webapp.model.User;
import com.example.webapp.repository.NotificationRepository;
import com.example.webapp.util.CurrentUserProvider;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final CurrentUserProvider currentUserProvider;

    public NotificationController(NotificationRepository notificationRepository,
                                  CurrentUserProvider currentUserProvider) {
        this.notificationRepository = notificationRepository;
        this.currentUserProvider = currentUserProvider;
    }

    @GetMapping
    public Map<String, Object> getAll(Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        List<NotificationResponse> items = notificationRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(NotificationResponse::new)
                .toList();
        long unreadCount = notificationRepository.countByUserAndIsReadFalse(user);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("notifications", items);
        result.put("unreadCount", unreadCount);
        return result;
    }

    @GetMapping("/unread-count")
    public Map<String, Long> getUnreadCount(Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return Map.of("unreadCount", notificationRepository.countByUserAndIsReadFalse(user));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markRead(@PathVariable Long id, Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return notificationRepository.findByIdAndUser(id, user)
                .map(n -> {
                    n.setRead(true);
                    notificationRepository.save(n);
                    return ResponseEntity.ok(new NotificationResponse(n));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/read-all")
    @Transactional
    public Map<String, Object> markAllRead(Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        int updated = notificationRepository.markAllRead(user);
        return Map.of("updated", updated, "unreadCount", 0);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return notificationRepository.findByIdAndUser(id, user)
                .map(n -> {
                    notificationRepository.delete(n);
                    return ResponseEntity.noContent().<Void>build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
