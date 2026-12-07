package com.tripnest.service;

import com.tripnest.dto.ConversationDetailResponse;
import com.tripnest.dto.ConversationMessageResponse;
import com.tripnest.dto.ConversationSummaryResponse;
import com.tripnest.entity.AiConversation;
import com.tripnest.entity.AiConversationMessage;
import com.tripnest.entity.ConversationMessageRole;
import com.tripnest.repository.AiConversationMessageRepository;
import com.tripnest.repository.AiConversationRepository;
import com.tripnest.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ConversationPersistenceService {

    private final AiConversationRepository conversationRepository;
    private final AiConversationMessageRepository messageRepository;
    private final UserRepository userRepository;

    @Transactional
    public ConversationSummaryResponse createConversation(Long userId) {
        var user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        LocalDateTime now = LocalDateTime.now();
        AiConversation conversation = new AiConversation();
        conversation.setUser(user);
        conversation.setTitle("New conversation");
        conversation.setCreatedAt(now);
        conversation.setUpdatedAt(now);
        return toSummary(conversationRepository.saveAndFlush(conversation));
    }

    @Transactional(readOnly = true)
    public List<ConversationSummaryResponse> getConversations(Long userId) {
        return conversationRepository.findAllByUserIdOrderByUpdatedAtDesc(userId)
                .stream().map(ConversationPersistenceService::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public ConversationDetailResponse getConversation(Long conversationId, Long userId) {
        AiConversation conversation = getOwnedConversation(conversationId, userId);
        List<ConversationMessageResponse> messages = messageRepository
                .findAllByConversationIdOrderByCreatedAtAscIdAsc(conversationId)
                .stream().map(ConversationPersistenceService::toResponse).toList();
        return toDetail(conversation, messages);
    }

    @Transactional
    public void deleteConversation(Long conversationId, Long userId) {
        conversationRepository.delete(getOwnedConversation(conversationId, userId));
    }

    @Transactional
    public ConversationMessageResponse addUserMessage(
            Long conversationId, Long userId, String clientMessageId, String content) {
        AiConversation conversation = getOwnedConversation(conversationId, userId);
        Optional<AiConversationMessage> existing = messageRepository
                .findByConversationIdAndClientMessageIdAndRole(
                        conversationId, clientMessageId, ConversationMessageRole.USER);
        if (existing.isPresent()) {
            if (!existing.get().getContent().equals(content)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "This message ID was already used for different content");
            }
            return toResponse(existing.get());
        }

        if (messageRepository.countByConversationId(conversationId) == 0) {
            conversation.setTitle(titleFrom(content));
        }
        LocalDateTime now = LocalDateTime.now();
        AiConversationMessage message = new AiConversationMessage();
        message.setConversation(conversation);
        message.setRole(ConversationMessageRole.USER);
        message.setContent(content);
        message.setClientMessageId(clientMessageId);
        message.setCreatedAt(now);
        conversation.setUpdatedAt(now);
        messageRepository.saveAndFlush(message);
        conversationRepository.saveAndFlush(conversation);
        return toResponse(message);
    }

    @Transactional(readOnly = true)
    public List<String> getHistoryBefore(Long conversationId, Long userId, Long messageId) {
        getOwnedConversation(conversationId, userId);
        List<AiConversationMessage> recent = messageRepository
                .findTop20ByConversationIdAndIdLessThanOrderByIdDesc(conversationId, messageId);
        List<String> history = new ArrayList<>(recent.size());
        for (int index = recent.size() - 1; index >= 0; index--) {
            AiConversationMessage message = recent.get(index);
            history.add(message.getRole().name() + ": " + message.getContent());
        }
        return history;
    }

    @Transactional(readOnly = true)
    public Optional<ConversationMessageResponse> findAssistantMessage(
            Long conversationId, Long userId, String clientMessageId) {
        getOwnedConversation(conversationId, userId);
        return messageRepository.findByConversationIdAndClientMessageIdAndRole(
                        conversationId, clientMessageId, ConversationMessageRole.ASSISTANT)
                .map(ConversationPersistenceService::toResponse);
    }

    @Transactional
    public ConversationMessageResponse addAssistantMessage(
            Long conversationId, Long userId, String clientMessageId, String content) {
        AiConversation conversation = getOwnedConversation(conversationId, userId);
        Optional<AiConversationMessage> existing = messageRepository
                .findByConversationIdAndClientMessageIdAndRole(
                        conversationId, clientMessageId, ConversationMessageRole.ASSISTANT);
        if (existing.isPresent()) {
            return toResponse(existing.get());
        }

        LocalDateTime now = LocalDateTime.now();
        AiConversationMessage message = new AiConversationMessage();
        message.setConversation(conversation);
        message.setRole(ConversationMessageRole.ASSISTANT);
        message.setContent(content);
        message.setClientMessageId(clientMessageId);
        message.setCreatedAt(now);
        conversation.setUpdatedAt(now);
        messageRepository.saveAndFlush(message);
        conversationRepository.saveAndFlush(conversation);
        return toResponse(message);
    }

    @Transactional(readOnly = true)
    public ConversationSummaryResponse getSummary(Long conversationId, Long userId) {
        return toSummary(getOwnedConversation(conversationId, userId));
    }

    private AiConversation getOwnedConversation(Long conversationId, Long userId) {
        return conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Conversation not found"));
    }

    private static String titleFrom(String content) {
        String title = content.replaceAll("\\s+", " ").trim();
        return title.length() <= 120 ? title : title.substring(0, 117) + "...";
    }

    private static ConversationSummaryResponse toSummary(AiConversation conversation) {
        return new ConversationSummaryResponse(
                conversation.getId(),
                conversation.getTitle(),
                conversation.getCreatedAt(),
                conversation.getUpdatedAt());
    }

    private static ConversationDetailResponse toDetail(
            AiConversation conversation, List<ConversationMessageResponse> messages) {
        return new ConversationDetailResponse(
                conversation.getId(),
                conversation.getTitle(),
                conversation.getCreatedAt(),
                conversation.getUpdatedAt(),
                messages);
    }

    private static ConversationMessageResponse toResponse(AiConversationMessage message) {
        return new ConversationMessageResponse(
                message.getId(),
                message.getRole().name(),
                message.getContent(),
                message.getClientMessageId(),
                message.getCreatedAt());
    }
}
