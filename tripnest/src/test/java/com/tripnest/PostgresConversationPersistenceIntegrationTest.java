package com.tripnest;

import com.tripnest.dto.AiGuideRequest;
import com.tripnest.dto.AiGuideResponse;
import com.tripnest.dto.SendConversationMessageRequest;
import com.tripnest.entity.User;
import com.tripnest.repository.AiConversationRepository;
import com.tripnest.repository.UserRepository;
import com.tripnest.service.AiGuideService;
import com.tripnest.service.ConversationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.TestPropertySource;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@TestPropertySource(properties = "tripnest.app.jwtSecret=postgres-integration-test-secret-key")
@EnabledIfSystemProperty(named = "tripnest.postgres.integration", matches = "true")
class PostgresConversationPersistenceIntegrationTest {

    @Autowired
    private ConversationService conversationService;

    @Autowired
    private AiConversationRepository conversationRepository;

    @Autowired
    private UserRepository userRepository;

    @MockBean
    private AiGuideService aiGuideService;

    @Test
    void conversationMessagesPersistInOrderAndRetriesDoNotDuplicateThem() {
        User owner = createUser();
        User otherUser = createUser();
        Long conversationId = null;
        try {
            when(aiGuideService.answer(any(AiGuideRequest.class)))
                    .thenReturn(new AiGuideResponse("Here is a plan.", List.of("Budget tips")));
            var created = conversationService.createConversation(owner.getId());
            conversationId = created.id();

            SendConversationMessageRequest request = messageRequest(
                    "Plan a three-day trip to Ooty", UUID.randomUUID().toString());
            var first = conversationService.sendMessage(conversationId, owner.getId(), request);
            var retry = conversationService.sendMessage(conversationId, owner.getId(), request);
            conversationService.sendMessage(
                    conversationId,
                    owner.getId(),
                    messageRequest("Make day two less expensive", UUID.randomUUID().toString()));
            Long createdConversationId = conversationId;

            assertEquals("Plan a three-day trip to Ooty", first.userMessage().content());
            assertEquals("Here is a plan.", first.assistantMessage().content());
            assertEquals(first.assistantMessage().id(), retry.assistantMessage().id());
            assertEquals(List.of("USER", "ASSISTANT", "USER", "ASSISTANT"),
                    conversationService.getConversation(createdConversationId, owner.getId())
                            .messages().stream().map(message -> message.role()).toList());
            assertEquals(1, conversationService.getConversations(owner.getId()).size());
            assertEquals(0, conversationService.getConversations(otherUser.getId()).size());
            ResponseStatusException hidden = assertThrows(
                    ResponseStatusException.class,
                    () -> conversationService.getConversation(createdConversationId, otherUser.getId()));
            assertEquals(404, hidden.getStatusCode().value());
            assertThrows(ResponseStatusException.class,
                    () -> conversationService.deleteConversation(createdConversationId, otherUser.getId()));
            assertEquals(1, conversationService.getConversations(owner.getId()).size());
            org.mockito.ArgumentCaptor<AiGuideRequest> historyCaptor =
                    org.mockito.ArgumentCaptor.forClass(AiGuideRequest.class);
            verify(aiGuideService, times(2)).answer(historyCaptor.capture());
            assertEquals(List.of(
                    "USER: Plan a three-day trip to Ooty",
                    "ASSISTANT: Here is a plan."),
                    historyCaptor.getAllValues().get(1).getHistory());

            conversationService.deleteConversation(createdConversationId, owner.getId());
            assertEquals(0, conversationService.getConversations(owner.getId()).size());
            conversationId = null;
        } finally {
            if (conversationId != null) {
                conversationRepository.deleteById(conversationId);
            }
            userRepository.delete(owner);
            userRepository.delete(otherUser);
        }
    }

    @Test
    void credentialLikeTextIsRedactedBeforeItIsPersistedOrSentToLocalAi() {
        User owner = createUser();
        Long conversationId = null;
        try {
            when(aiGuideService.answer(any(AiGuideRequest.class)))
                    .thenReturn(new AiGuideResponse("I will not repeat credentials.", List.of()));
            conversationId = conversationService.createConversation(owner.getId()).id();
            String createdConversationId = UUID.randomUUID().toString();
            SendConversationMessageRequest request =
                    messageRequest("Use api_key=private-example-value only in local configuration", createdConversationId);

            var response = conversationService.sendMessage(conversationId, owner.getId(), request);

            assertTrue(response.userMessage().content().contains("api_key=[REDACTED]"));
            assertFalse(response.userMessage().content().contains("private-example-value"));
            org.mockito.ArgumentCaptor<AiGuideRequest> captor =
                    org.mockito.ArgumentCaptor.forClass(AiGuideRequest.class);
            verify(aiGuideService).answer(captor.capture());
            assertTrue(captor.getValue().getPrompt().contains("[REDACTED]"));
            assertFalse(captor.getValue().getPrompt().contains("private-example-value"));
        } finally {
            if (conversationId != null) {
                conversationRepository.deleteById(conversationId);
            }
            userRepository.delete(owner);
        }
    }

    @Test
    void credentialAssignmentsWithSpacesAreRedactedBeforePersistence() {
        User owner = createUser();
        Long conversationId = null;
        try {
            when(aiGuideService.answer(any(AiGuideRequest.class)))
                    .thenReturn(new AiGuideResponse("Understood.", List.of()));
            conversationId = conversationService.createConversation(owner.getId()).id();
            var response = conversationService.sendMessage(
                    conversationId,
                    owner.getId(),
                    messageRequest("password=two words must not be stored", UUID.randomUUID().toString()));

            assertTrue(response.userMessage().content().contains("password=[REDACTED]"));
            assertFalse(response.userMessage().content().contains("two words"));
        } finally {
            if (conversationId != null) {
                conversationRepository.deleteById(conversationId);
            }
            userRepository.delete(owner);
        }
    }

    @Test
    void userMessageRemainsPersistedWhenLocalAiFails() {
        User owner = createUser();
        Long conversationId = null;
        try {
            when(aiGuideService.answer(any(AiGuideRequest.class)))
                    .thenThrow(new ResponseStatusException(
                            org.springframework.http.HttpStatus.GATEWAY_TIMEOUT, "Provider timeout"));
            conversationId = conversationService.createConversation(owner.getId()).id();
            SendConversationMessageRequest request =
                    messageRequest("Plan a quiet weekend", UUID.randomUUID().toString());
            Long createdConversationId = conversationId;

            assertThrows(ResponseStatusException.class,
                    () -> conversationService.sendMessage(createdConversationId, owner.getId(), request));

            var reloaded = conversationService.getConversation(createdConversationId, owner.getId());
            assertEquals(1, reloaded.messages().size());
            assertEquals("USER", reloaded.messages().get(0).role());
            assertEquals("Plan a quiet weekend", reloaded.messages().get(0).content());
        } finally {
            if (conversationId != null) {
                conversationRepository.deleteById(conversationId);
            }
            userRepository.delete(owner);
        }
    }

    private User createUser() {
        String unique = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        return userRepository.saveAndFlush(
                new User("chat-it-" + unique, "chat-it-" + unique + "@example.test", "temporary-test-password"));
    }

    private static SendConversationMessageRequest messageRequest(String content, String clientMessageId) {
        SendConversationMessageRequest request = new SendConversationMessageRequest();
        request.setContent(content);
        request.setClientMessageId(clientMessageId);
        return request;
    }
}
