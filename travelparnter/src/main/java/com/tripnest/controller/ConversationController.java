package com.tripnest.controller;

import com.tripnest.dto.ConversationDetailResponse;
import com.tripnest.dto.ConversationSummaryResponse;
import com.tripnest.dto.SendConversationMessageRequest;
import com.tripnest.dto.SendConversationMessageResponse;
import com.tripnest.security.services.UserDetailsImpl;
import com.tripnest.service.ConversationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/ai/conversations")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class ConversationController {

    private final ConversationService conversationService;

    @GetMapping
    public ResponseEntity<List<ConversationSummaryResponse>> getConversations(
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        return ResponseEntity.ok(conversationService.getConversations(currentUser.getId()));
    }

    @PostMapping
    public ResponseEntity<ConversationSummaryResponse> createConversation(
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(conversationService.createConversation(currentUser.getId()));
    }

    @GetMapping("/{conversationId}")
    public ResponseEntity<ConversationDetailResponse> getConversation(
            @PathVariable Long conversationId,
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        return ResponseEntity.ok(
                conversationService.getConversation(conversationId, currentUser.getId()));
    }

    @PostMapping("/{conversationId}/messages")
    public ResponseEntity<SendConversationMessageResponse> sendMessage(
            @PathVariable Long conversationId,
            @AuthenticationPrincipal UserDetailsImpl currentUser,
            @Valid @RequestBody SendConversationMessageRequest request) {
        return ResponseEntity.ok(conversationService.sendMessage(
                conversationId, currentUser.getId(), request));
    }

    @DeleteMapping("/{conversationId}")
    public ResponseEntity<Void> deleteConversation(
            @PathVariable Long conversationId,
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        conversationService.deleteConversation(conversationId, currentUser.getId());
        return ResponseEntity.noContent().build();
    }
}
