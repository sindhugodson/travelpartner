package com.tripnest.controller;
import com.tripnest.dto.*;
import com.tripnest.entity.ERole;
import com.tripnest.entity.Role;
import com.tripnest.entity.User;
import com.tripnest.repository.RoleRepository;
import com.tripnest.repository.UserRepository;
import com.tripnest.security.jwt.JwtUtils;
import com.tripnest.security.services.UserDetailsImpl;
import com.tripnest.service.PasswordResetEmailService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * REST controller for authentication endpoints.
 * <p>
 * Public endpoints (no auth required):
 *   POST /api/auth/signin   — Login and receive JWT
 *   POST /api/auth/signup   — Register a new user
 */
@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder encoder;
    private final JwtUtils jwtUtils;
    private final PasswordResetEmailService passwordResetEmailService;
    private final RestClient restClient = RestClient.create();

    @Value("${tripnest.app.googleClientId:}")
    private String googleClientId;

    /**
     * Sign in — authenticates user and returns a JWT token.
     */
    @PostMapping("/signin")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getUsername(),
                        loginRequest.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = jwtUtils.generateJwtToken(authentication);

        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        List<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.toList());

        return ResponseEntity.ok(new JwtResponse(
                jwt,
                userDetails.getId(),
                userDetails.getUsername(),
                userDetails.getEmail(),
                userDetails.getFirstName(),
                userDetails.getLastName(),
                userDetails.getPhone(),
                roles));
    }

    /**
     * Sign up — registers a new user with the specified role.
     * Default role is ROLE_TRAVELER if none specified.
     */
    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@Valid @RequestBody SignupRequest signUpRequest) {
        if (userRepository.existsByUsername(signUpRequest.getUsername())) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Error: Username is already taken!"));
        }

        if (userRepository.existsByEmail(signUpRequest.getEmail())) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Error: Email is already in use!"));
        }

        // Create new user account
        User user = new User(
                signUpRequest.getUsername(),
                signUpRequest.getEmail(),
                encoder.encode(signUpRequest.getPassword()));
        user.setFirstName(signUpRequest.getFirstName());
        user.setLastName(signUpRequest.getLastName());
        user.setPhone(signUpRequest.getPhone());

        Role travelerRole = roleRepository.findByName(ERole.ROLE_TRAVELER)
                .orElseThrow(() -> new IllegalStateException("Role TRAVELER has not been seeded"));
        user.setRoles(Set.of(travelerRole));
        userRepository.save(user);

        return ResponseEntity.ok(new MessageResponse("User registered successfully!"));
    }

    private final com.tripnest.repository.PasswordResetTokenRepository passwordResetTokenRepository;

    /**
     * Forgot Password — generates a 15-minute reset token.
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        if (!passwordResetEmailService.isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Password reset email is not configured");
        }

        userRepository.findByEmail(request.getEmail()).ifPresent(user -> {
            passwordResetTokenRepository.findByUser(user)
                    .ifPresent(passwordResetTokenRepository::delete);

            String token = java.util.UUID.randomUUID().toString();
            com.tripnest.entity.PasswordResetToken resetToken = new com.tripnest.entity.PasswordResetToken(
                    token, user, java.time.LocalDateTime.now().plusMinutes(15));
            passwordResetTokenRepository.save(resetToken);

            passwordResetEmailService.sendResetLink(user.getEmail(), token);
        });

        return ResponseEntity.accepted().body(new MessageResponse(
                "If an account exists for that email, password reset instructions have been sent."));
    }

    /**
     * Reset Password — updates user password using validated reset token.
     */
    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        com.tripnest.entity.PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(request.getToken())
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.BAD_REQUEST, "Invalid or expired reset token"));

        if (resetToken.isExpired()) {
            passwordResetTokenRepository.delete(resetToken);
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Reset token has expired");
        }

        User user = resetToken.getUser();
        user.setPassword(encoder.encode(request.getNewPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);

        passwordResetTokenRepository.delete(resetToken);
        return ResponseEntity.ok(new MessageResponse("Password has been reset successfully. You can now login."));
    }

    /**
     * OAuth2 Social Sign-In — Google Login integration.
     */
    @PostMapping("/oauth2/google")
    public ResponseEntity<?> oauth2GoogleLogin(@Valid @RequestBody OAuth2LoginRequest request) {
        Map<String, String> claims = verifyGoogleCredential(request.getCredential());
        String email = claims.get("email");
        String name = claims.getOrDefault("name", "");
        User user = userRepository.findByEmail(email)
                .orElseGet(() -> {
                    String baseUsername = email.split("@")[0];
                    String username = baseUsername;
                    int suffix = 1;
                    while (userRepository.existsByUsername(username)) {
                        username = baseUsername + suffix++;
                    }

                    User newUser = new User(username, email, encoder.encode(java.util.UUID.randomUUID().toString()));
                    String[] names = name.split(" ", 2);
                    newUser.setFirstName(names.length > 0 ? names[0] : "");
                    if (names.length > 1) newUser.setLastName(names[1]);
                    if (claims.get("picture") != null) newUser.setAvatarUrl(claims.get("picture"));

                    Role travelerRole = roleRepository.findByName(ERole.ROLE_TRAVELER)
                            .orElseThrow(() -> new IllegalStateException("Role TRAVELER has not been seeded"));
                    newUser.setRoles(Set.of(travelerRole));
                    return userRepository.save(newUser);
                });

        UserDetailsImpl userDetails = UserDetailsImpl.build(user);
        Authentication authentication = new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = jwtUtils.generateJwtToken(authentication);

        List<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.toList());

        return ResponseEntity.ok(new JwtResponse(
                jwt,
                userDetails.getId(),
                userDetails.getUsername(),
                userDetails.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                roles
        ));
    }

    private Map<String, String> verifyGoogleCredential(String credential) {
        if (googleClientId == null || googleClientId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Google sign-in is not configured");
        }

        try {
            Map<String, String> claims = restClient.get()
                    .uri("https://oauth2.googleapis.com/tokeninfo?id_token={credential}", credential)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            if (claims == null
                    || !googleClientId.equals(claims.get("aud"))
                    || !("accounts.google.com".equals(claims.get("iss"))
                    || "https://accounts.google.com".equals(claims.get("iss")))
                    || !"true".equalsIgnoreCase(claims.get("email_verified"))
                    || claims.get("email") == null
                    || claims.get("sub") == null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google credential");
            }
            return claims;
        } catch (RestClientException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google credential", ex);
        }
    }
}
