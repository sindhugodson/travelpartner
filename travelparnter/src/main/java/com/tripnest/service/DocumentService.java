package com.tripnest.service;

import com.tripnest.dto.DocumentResponse;
import com.tripnest.entity.*;
import com.tripnest.repository.TravelDocumentRepository;
import com.tripnest.repository.TripMemberRepository;
import com.tripnest.repository.TripRepository;
import com.tripnest.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.unit.DataSize;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service for travel document upload, list, download, and delete.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class DocumentService {

    @Value("${tripnest.upload.dir:uploads}")
    private String uploadDir;

    @Value("${spring.servlet.multipart.max-file-size:10MB}")
    private DataSize maxFileSize;

    private final TravelDocumentRepository documentRepository;
    private final TripRepository tripRepository;
    private final TripMemberRepository tripMemberRepository;
    private final UserRepository userRepository;

    // -------------------------------------------------------------------------
    // Upload
    // -------------------------------------------------------------------------

    public DocumentResponse uploadDocument(Long tripId, Long userId, String docTypeStr, MultipartFile file) {
        Trip trip = findTripWithAccess(tripId, userId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        String suppliedName = file.getOriginalFilename();
        if (file.isEmpty() || suppliedName == null || suppliedName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A non-empty file is required");
        }
        if (file.getSize() > maxFileSize.toBytes()) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "File exceeds the configured upload size limit");
        }

        DocumentType docType;
        try {
            docType = DocumentType.valueOf(docTypeStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            docType = DocumentType.OTHER;
        }

        // Build storage path: uploads/trips/{tripId}/{uuid}_{originalName}
        String originalName = suppliedName.replace('\\', '/');
        originalName = originalName.substring(originalName.lastIndexOf('/') + 1);
        originalName = originalName.replaceAll("[\\r\\n\"\\\\]", "_");
        if (originalName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A valid file name is required");
        }
        String extension = getExtension(originalName);
        if (!List.of("pdf", "jpg", "jpeg", "png", "gif", "webp").contains(extension)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only PDF and raster image files are supported");
        }
        validateFileSignature(extension, file);
        String storedName = UUID.randomUUID() + "_" + originalName;
        Path targetDir = Paths.get(uploadDir, "trips", tripId.toString());
        Path targetPath = targetDir.resolve(storedName);

        try {
            Files.createDirectories(targetDir);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not store file: " + e.getMessage());
        }

        TravelDocument doc = new TravelDocument();
        doc.setTrip(trip);
        doc.setUser(user);
        doc.setDocType(docType);
        doc.setFileName(originalName);
        doc.setFilePath(targetPath.toString());

        return toResponse(documentRepository.save(doc), tripId);
    }

    // -------------------------------------------------------------------------
    // Read
    // -------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<DocumentResponse> getDocuments(Long tripId, Long userId) {
        findTripWithAccess(tripId, userId);
        return documentRepository.findByTripIdOrderByUploadedAtDesc(tripId)
                .stream()
                .map(d -> toResponse(d, tripId))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Resource loadFileAsResource(Long tripId, Long docId, Long userId) {
        findTripWithAccess(tripId, userId);
        TravelDocument doc = documentRepository.findByIdAndTripId(docId, tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        try {
            Path filePath = Paths.get(doc.getFilePath());
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found on disk");
            }
            return resource;
        } catch (MalformedURLException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Invalid file path");
        }
    }

    public String getFileName(Long tripId, Long docId, Long userId) {
        findTripWithAccess(tripId, userId);
        TravelDocument doc = documentRepository.findByIdAndTripId(docId, tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        return doc.getFileName();
    }

    public String getContentType(Long tripId, Long docId, Long userId) {
        findTripWithAccess(tripId, userId);
        TravelDocument doc = documentRepository.findByIdAndTripId(docId, tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        return switch (getExtension(doc.getFileName())) {
            case "pdf" -> "application/pdf";
            case "jpg", "jpeg" -> "image/jpeg";
            case "png" -> "image/png";
            case "gif" -> "image/gif";
            case "webp" -> "image/webp";
            default -> "application/octet-stream";
        };
    }

    // -------------------------------------------------------------------------
    // Delete
    // -------------------------------------------------------------------------

    public void deleteDocument(Long tripId, Long docId, Long userId) {
        findTripWithAccess(tripId, userId);
        TravelDocument doc = documentRepository.findByIdAndTripId(docId, tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        if (!doc.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your document");
        }
        // Delete physical file
        try {
            Files.deleteIfExists(Paths.get(doc.getFilePath()));
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not delete the document file", e);
        }
        documentRepository.delete(doc);
    }

    private Trip findTripWithAccess(Long tripId, Long userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found"));
        boolean isOwner = trip.getUser().getId().equals(userId);
        boolean isAcceptedMember = tripMemberRepository.findByTripIdAndUserId(tripId, userId)
                .map(member -> member.getStatus() == MemberStatus.ACCEPTED)
                .orElse(false);
        if (!isOwner && !isAcceptedMember) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this trip");
        }
        return trip;
    }

    private String getExtension(String fileName) {
        int dot = fileName.lastIndexOf('.');
        return dot < 0 ? "" : fileName.substring(dot + 1).toLowerCase(java.util.Locale.ROOT);
    }

    private void validateFileSignature(String extension, MultipartFile file) {
        byte[] header;
        try (InputStream input = file.getInputStream()) {
            header = input.readNBytes(12);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read uploaded file", e);
        }

        boolean matches = switch (extension) {
            case "pdf" -> startsWith(header, 0, "%PDF-".getBytes(StandardCharsets.US_ASCII));
            case "jpg", "jpeg" -> header.length >= 3
                    && header[0] == (byte) 0xFF && header[1] == (byte) 0xD8 && header[2] == (byte) 0xFF;
            case "png" -> startsWith(header, 0,
                    new byte[] {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10});
            case "gif" -> startsWith(header, 0, "GIF87a".getBytes(StandardCharsets.US_ASCII))
                    || startsWith(header, 0, "GIF89a".getBytes(StandardCharsets.US_ASCII));
            case "webp" -> startsWith(header, 0, "RIFF".getBytes(StandardCharsets.US_ASCII))
                    && startsWith(header, 8, "WEBP".getBytes(StandardCharsets.US_ASCII));
            default -> false;
        };
        if (!matches) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "File content does not match its file extension");
        }
    }

    private boolean startsWith(byte[] value, int offset, byte[] prefix) {
        if (value.length < offset + prefix.length) {
            return false;
        }
        for (int i = 0; i < prefix.length; i++) {
            if (value[offset + i] != prefix[i]) {
                return false;
            }
        }
        return true;
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private DocumentResponse toResponse(TravelDocument doc, Long tripId) {
        DocumentResponse res = new DocumentResponse();
        res.setId(doc.getId());
        res.setTripId(tripId);
        res.setUserId(doc.getUser().getId());
        res.setUploaderUsername(doc.getUser().getUsername());
        res.setDocType(doc.getDocType());
        res.setFileName(doc.getFileName());
        res.setDownloadUrl("/api/trips/" + tripId + "/documents/" + doc.getId() + "/download");
        res.setUploadedAt(doc.getUploadedAt());
        return res;
    }
}
