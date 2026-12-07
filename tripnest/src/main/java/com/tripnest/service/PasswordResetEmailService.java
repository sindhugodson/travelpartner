package com.tripnest.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class PasswordResetEmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${tripnest.app.mailFrom:}")
    private String mailFrom;

    @Value("${tripnest.app.frontendUrl:http://localhost:3000}")
    private String frontendUrl;

    public boolean isConfigured() {
        return StringUtils.hasText(mailHost)
                && StringUtils.hasText(mailFrom)
                && mailSenderProvider.getIfAvailable() != null;
    }

    public void sendResetLink(String email, String token) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (!isConfigured() || mailSender == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Password reset email is not configured");
        }

        String baseUrl = frontendUrl.endsWith("/") ? frontendUrl : frontendUrl + "/";
        String resetUrl = baseUrl + "reset-password?token=" + token;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailFrom);
        message.setTo(email);
        message.setSubject("Reset your TripNest password");
        message.setText("Use this link within 15 minutes to reset your password:\n\n" + resetUrl);

        try {
            mailSender.send(message);
        } catch (MailException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Could not send password reset email", ex);
        }
    }
}
