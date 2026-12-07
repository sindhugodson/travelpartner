package com.tripnest;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripnest.dto.AiGuideRequest;
import com.tripnest.dto.AiGuideResponse;
import com.tripnest.entity.User;
import com.tripnest.repository.UserRepository;
import com.tripnest.security.services.UserDetailsImpl;
import com.tripnest.service.AiGuideService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;
import java.util.List;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:conversation-security;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.locations=classpath:db/h2-migration",
        "spring.jpa.hibernate.ddl-auto=validate",
        "tripnest.app.jwtSecret=test-secret-key-that-is-at-least-32-bytes-long"
})
class ConversationControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AiGuideService aiGuideService;

    private User owner;
    private User otherUser;

    @BeforeEach
    void setUp() {
        String unique = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        owner = userRepository.saveAndFlush(
                new User("co" + unique, "co" + unique + "@example.test", "not-a-password"));
        otherUser = userRepository.saveAndFlush(
                new User("ot" + unique, "ot" + unique + "@example.test", "not-a-password"));
    }

    @Test
    void conversationEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/ai/conversations"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/ai/conversations"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void conversationCannotBeReadMessagedOrDeletedByAnotherUser() throws Exception {
        String response = mockMvc.perform(post("/api/ai/conversations")
                        .with(authenticatedAs(owner)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long conversationId = objectMapper.readTree(response).get("id").asLong();

        mockMvc.perform(get("/api/ai/conversations/{id}", conversationId)
                        .with(authenticatedAs(otherUser)))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/ai/conversations/{id}/messages", conversationId)
                        .with(authenticatedAs(otherUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(messageJson("Do not access this conversation", UUID.randomUUID().toString())))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/ai/conversations/{id}", conversationId)
                        .with(authenticatedAs(otherUser)))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/ai/conversations/{id}", conversationId)
                        .with(authenticatedAs(owner)))
                .andExpect(status().isOk());
    }

    @Test
    void messageRequestsRejectOversizedContentAndMalformedIdempotencyKeys() throws Exception {
        String response = mockMvc.perform(post("/api/ai/conversations")
                        .with(authenticatedAs(owner)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long conversationId = objectMapper.readTree(response).get("id").asLong();

        mockMvc.perform(post("/api/ai/conversations/{id}/messages", conversationId)
                        .with(authenticatedAs(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(messageJson("x".repeat(2001), UUID.randomUUID().toString())))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/ai/conversations/{id}/messages", conversationId)
                        .with(authenticatedAs(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(messageJson("Valid length", "not-a-uuid")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void persistedHistoryIsSentToTheLocalProviderInChronologicalOrder() throws Exception {
        when(aiGuideService.answer(any(AiGuideRequest.class)))
                .thenReturn(new AiGuideResponse("First reply", List.of()))
                .thenReturn(new AiGuideResponse("Second reply", List.of()));
        String response = mockMvc.perform(post("/api/ai/conversations")
                        .with(authenticatedAs(owner)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long conversationId = objectMapper.readTree(response).get("id").asLong();

        mockMvc.perform(post("/api/ai/conversations/{id}/messages", conversationId)
                        .with(authenticatedAs(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(messageJson("First question", UUID.randomUUID().toString())))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/ai/conversations/{id}/messages", conversationId)
                        .with(authenticatedAs(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(messageJson("Follow-up", UUID.randomUUID().toString())))
                .andExpect(status().isOk());

        org.mockito.ArgumentCaptor<AiGuideRequest> requests =
                org.mockito.ArgumentCaptor.forClass(AiGuideRequest.class);
        verify(aiGuideService, times(2)).answer(requests.capture());
        assertEquals(List.of("USER: First question", "ASSISTANT: First reply"),
                requests.getAllValues().get(1).getHistory());

        String detail = mockMvc.perform(get("/api/ai/conversations/{id}", conversationId)
                        .with(authenticatedAs(owner)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        var messages = objectMapper.readTree(detail).get("messages");
        assertEquals(4, messages.size());
        assertEquals("First question", messages.get(0).get("content").asText());
        assertEquals("First reply", messages.get(1).get("content").asText());
        assertEquals("Follow-up", messages.get(2).get("content").asText());
        assertEquals("Second reply", messages.get(3).get("content").asText());
    }

    @Test
    void localProviderFailureKeepsTheUserMessageButDoesNotPersistAFakeReply() throws Exception {
        when(aiGuideService.answer(any(AiGuideRequest.class)))
                .thenThrow(new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                        "Ollama is unavailable."));
        String response = mockMvc.perform(post("/api/ai/conversations")
                        .with(authenticatedAs(owner)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long conversationId = objectMapper.readTree(response).get("id").asLong();

        mockMvc.perform(post("/api/ai/conversations/{id}/messages", conversationId)
                        .with(authenticatedAs(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(messageJson("Plan a quiet weekend", UUID.randomUUID().toString())))
                .andExpect(status().isServiceUnavailable());

        String detail = mockMvc.perform(get("/api/ai/conversations/{id}", conversationId)
                        .with(authenticatedAs(owner)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        var messages = objectMapper.readTree(detail).get("messages");
        assertEquals(1, messages.size());
        assertEquals("USER", messages.get(0).get("role").asText());
        assertEquals("Plan a quiet weekend", messages.get(0).get("content").asText());
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor authenticatedAs(User user) {
        UserDetailsImpl principal = UserDetailsImpl.build(user);
        return authentication(new UsernamePasswordAuthenticationToken(
                principal, null, principal.getAuthorities()));
    }

    private String messageJson(String content, String clientMessageId) throws Exception {
        return objectMapper.writeValueAsString(java.util.Map.of(
                "content", content,
                "clientMessageId", clientMessageId));
    }
}
