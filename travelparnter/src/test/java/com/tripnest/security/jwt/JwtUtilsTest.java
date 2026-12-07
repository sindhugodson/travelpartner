package com.tripnest.security.jwt;

import com.tripnest.entity.User;
import com.tripnest.security.services.UserDetailsImpl;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtUtilsTest {

    @Test
    void generatedTokenIncludesUserTokenVersion() {
        JwtUtils jwtUtils = new JwtUtils();
        ReflectionTestUtils.setField(jwtUtils, "jwtSecret",
                "tripnest-test-secret-key-at-least-32-bytes");
        ReflectionTestUtils.setField(jwtUtils, "jwtExpirationMs", 60_000);

        User user = new User();
        user.setId(1L);
        user.setUsername("alice");
        user.setTokenVersion(3);
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                UserDetailsImpl.build(user), null);

        String token = jwtUtils.generateJwtToken(authentication);

        assertTrue(jwtUtils.validateJwtToken(token));
        assertEquals(3, jwtUtils.getTokenVersionFromJwtToken(token));
    }
}
