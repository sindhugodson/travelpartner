package com.tripnest.service;

import com.tripnest.entity.TravelDocument;
import com.tripnest.entity.Trip;
import com.tripnest.entity.User;
import com.tripnest.repository.TravelDocumentRepository;
import com.tripnest.repository.TripMemberRepository;
import com.tripnest.repository.TripRepository;
import com.tripnest.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.util.unit.DataSize;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DocumentServiceTest {

    @Mock
    private TravelDocumentRepository documentRepository;

    @Mock
    private TripRepository tripRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private DocumentService documentService;

    @TempDir
    private Path uploadDir;

    private User owner;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(documentService, "uploadDir", uploadDir.toString());
        ReflectionTestUtils.setField(documentService, "maxFileSize", DataSize.ofMegabytes(10));
        owner = new User();
        owner.setId(1L);
        Trip trip = new Trip();
        trip.setId(7L);
        trip.setUser(owner);
        when(tripRepository.findById(7L)).thenReturn(Optional.of(trip));
        when(userRepository.findById(1L)).thenReturn(Optional.of(owner));
    }

    @Test
    void uploadRejectsContentThatDoesNotMatchTheFileExtension() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "itinerary.pdf", "application/pdf", "not a PDF".getBytes(StandardCharsets.UTF_8));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> documentService.uploadDocument(7L, 1L, "OTHER", file));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertFalse(Files.exists(uploadDir.resolve("trips").resolve("7")));
        verify(documentRepository, never()).save(any(TravelDocument.class));
    }

    @Test
    void uploadAcceptsPdfWithMatchingSignature() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "itinerary.pdf", "application/pdf", "%PDF-1.7".getBytes(StandardCharsets.US_ASCII));
        when(documentRepository.save(any(TravelDocument.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        documentService.uploadDocument(7L, 1L, "OTHER", file);

        try (var storedFiles = Files.list(uploadDir.resolve("trips").resolve("7"))) {
            assertTrue(storedFiles.findAny().isPresent());
        }
        verify(documentRepository).save(any(TravelDocument.class));
    }

    @Test
    void uploadRejectsFilesLargerThanTheConfiguredLimit() {
        MultipartFile file = mock(MultipartFile.class);
        when(file.isEmpty()).thenReturn(false);
        when(file.getOriginalFilename()).thenReturn("large.pdf");
        when(file.getSize()).thenReturn(DataSize.ofMegabytes(10).toBytes() + 1);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> documentService.uploadDocument(7L, 1L, "OTHER", file));

        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, exception.getStatusCode());
        verify(documentRepository, never()).save(any(TravelDocument.class));
    }

    @Test
    void uploadRejectsHtmlAndSvgExtensions() {
        for (String fileName : new String[] {"payload.html", "image.svg"}) {
            MockMultipartFile file = new MockMultipartFile(
                    "file", fileName, "text/html", "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8));

            ResponseStatusException exception = assertThrows(
                    ResponseStatusException.class,
                    () -> documentService.uploadDocument(7L, 1L, "OTHER", file));

            assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        }
        verify(documentRepository, never()).save(any(TravelDocument.class));
    }
}
