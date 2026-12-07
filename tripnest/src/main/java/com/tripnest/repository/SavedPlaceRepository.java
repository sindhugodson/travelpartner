package com.tripnest.repository;

import com.tripnest.entity.SavedPlace;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SavedPlaceRepository extends JpaRepository<SavedPlace, Long> {

    List<SavedPlace> findAllByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<SavedPlace> findByUserIdAndProviderPlaceId(Long userId, String providerPlaceId);

    Optional<SavedPlace> findByIdAndUserId(Long id, Long userId);
}
