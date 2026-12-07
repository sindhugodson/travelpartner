package com.tripnest.repository;

import com.tripnest.entity.AiConversationMessage;
import com.tripnest.entity.ConversationMessageRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AiConversationMessageRepository extends JpaRepository<AiConversationMessage, Long> {

    List<AiConversationMessage> findAllByConversationIdOrderByCreatedAtAscIdAsc(Long conversationId);

    List<AiConversationMessage> findTop20ByConversationIdAndIdLessThanOrderByIdDesc(
            Long conversationId, Long beforeMessageId);

    Optional<AiConversationMessage> findByConversationIdAndClientMessageIdAndRole(
            Long conversationId, String clientMessageId, ConversationMessageRole role);

    long countByConversationId(Long conversationId);

}
