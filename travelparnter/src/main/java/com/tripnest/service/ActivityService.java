package com.tripnest.service;

import com.tripnest.dto.ActivityRequest;
import com.tripnest.dto.ActivityResponse;
import com.tripnest.entity.Activity;
import com.tripnest.entity.Itinerary;
import com.tripnest.entity.MemberStatus;
import com.tripnest.entity.Trip;
import com.tripnest.repository.ActivityRepository;
import com.tripnest.repository.ItineraryRepository;
import com.tripnest.repository.TripMemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Objects;
import java.util.ArrayList;
import java.util.stream.Collectors;

/**
 * Service for activity CRUD operations within an itinerary day.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ActivityService {

    private final ActivityRepository activityRepository;
    private final ItineraryRepository itineraryRepository;
    private final TripMemberRepository tripMemberRepository;

    public ActivityResponse addActivity(Long itineraryId, Long userId, ActivityRequest request) {
        Itinerary itinerary = findItineraryWithAccess(itineraryId, userId);

        Activity activity = new Activity();
        activity.setItinerary(itinerary);
        if (request.getSequenceNumber() == null) {
            activity.setSequenceNumber(itinerary.getActivities().stream()
                    .map(Activity::getSequenceNumber)
                    .filter(Objects::nonNull)
                    .max(Integer::compareTo)
                    .orElse(0) + 1);
        }
        applyRequest(activity, request);

        return toResponse(activityRepository.save(activity));
    }

    public List<ActivityResponse> addGeneratedActivities(
            Long tripId, Long itineraryId, Long userId, List<ActivityRequest> requests) {
        if (requests == null || requests.isEmpty() || requests.size() > 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid generated activity count");
        }
        Itinerary itinerary = findItineraryWithAccess(itineraryId, userId);
        if (!itinerary.getTrip().getId().equals(tripId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Itinerary not found");
        }
        if (!itinerary.getActivities().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "AI generation is only available for itinerary days without activities");
        }

        List<Activity> activities = new ArrayList<>();
        for (int index = 0; index < requests.size(); index++) {
            Activity activity = new Activity();
            activity.setItinerary(itinerary);
            applyRequest(activity, requests.get(index));
            activity.setSequenceNumber(index + 1);
            activity.setCost(null);
            activity.setLatitude(null);
            activity.setLongitude(null);
            activities.add(activity);
        }

        return activityRepository.saveAll(activities).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityResponse> getActivities(Long itineraryId, Long userId) {
        findItineraryWithAccess(itineraryId, userId);
        return activityRepository.findByItineraryIdOrderBySequenceNumberAscStartTimeAsc(itineraryId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public ActivityResponse updateActivity(Long activityId, Long itineraryId, Long userId, ActivityRequest request) {
        findItineraryWithAccess(itineraryId, userId);
        Activity activity = activityRepository.findByIdAndItineraryId(activityId, itineraryId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found"));
        applyRequest(activity, request);
        return toResponse(activityRepository.save(activity));
    }

    public void deleteActivity(Long activityId, Long itineraryId, Long userId) {
        findItineraryWithAccess(itineraryId, userId);
        Activity activity = activityRepository.findByIdAndItineraryId(activityId, itineraryId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found"));
        activityRepository.delete(activity);
    }

    public List<ActivityResponse> reorderActivities(Long itineraryId, Long userId, List<Long> activityIds) {
        findItineraryWithAccess(itineraryId, userId);
        List<Activity> activities = activityRepository.findByItineraryIdOrderBySequenceNumberAscStartTimeAsc(itineraryId);
        if (activityIds == null || activityIds.size() != activities.size()
                || activityIds.stream().distinct().count() != activityIds.size()
                || !activities.stream().map(Activity::getId).collect(java.util.stream.Collectors.toSet())
                        .equals(new java.util.HashSet<>(activityIds))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "The reordered activity list must contain every activity in this itinerary exactly once");
        }
        java.util.Map<Long, Activity> byId = activities.stream()
                .collect(java.util.stream.Collectors.toMap(Activity::getId, activity -> activity));
        for (int index = 0; index < activityIds.size(); index++) {
            byId.get(activityIds.get(index)).setSequenceNumber(index + 1);
        }
        activityRepository.saveAll(activities);
        return activityIds.stream().map(byId::get).map(this::toResponse).toList();
    }

    private Itinerary findItineraryWithAccess(Long itineraryId, Long userId) {
        Itinerary itinerary = itineraryRepository.findById(itineraryId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Itinerary not found"));
        Trip trip = itinerary.getTrip();
        boolean isOwner = trip.getUser().getId().equals(userId);
        boolean isAcceptedMember = tripMemberRepository.findByTripIdAndUserId(trip.getId(), userId)
                .map(member -> member.getStatus() == MemberStatus.ACCEPTED)
                .orElse(false);
        if (!isOwner && !isAcceptedMember) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this trip");
        }
        return itinerary;
    }

    private void applyRequest(Activity activity, ActivityRequest req) {
        if ((req.getLatitude() == null) != (req.getLongitude() == null)
                || (req.getLatitude() != null
                    && (!Double.isFinite(req.getLatitude()) || !Double.isFinite(req.getLongitude())))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Latitude and longitude must be supplied together as finite values");
        }
        if (req.getStartTime() != null && req.getEndTime() != null
                && req.getEndTime().isBefore(req.getStartTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Activity end time cannot be before start time");
        }
        activity.setName(req.getName());
        activity.setDescription(req.getDescription());
        activity.setActivityType(req.getActivityType() != null ? req.getActivityType() : activity.getActivityType());
        activity.setStartTime(req.getStartTime());
        activity.setEndTime(req.getEndTime());
        activity.setLocation(req.getLocation());
        activity.setCost(req.getCost());
        activity.setLatitude(req.getLatitude());
        activity.setLongitude(req.getLongitude());
        activity.setVisitDurationMinutes(req.getVisitDurationMinutes());
        if (req.getSequenceNumber() != null) {
            activity.setSequenceNumber(req.getSequenceNumber());
        }
    }

    public ActivityResponse toResponse(Activity activity) {
        ActivityResponse res = new ActivityResponse();
        res.setId(activity.getId());
        res.setName(activity.getName());
        res.setDescription(activity.getDescription());
        res.setActivityType(activity.getActivityType());
        res.setStartTime(activity.getStartTime());
        res.setEndTime(activity.getEndTime());
        res.setLocation(activity.getLocation());
        res.setCost(activity.getCost());
        res.setItineraryId(activity.getItinerary().getId());
        res.setLatitude(activity.getLatitude());
        res.setLongitude(activity.getLongitude());
        res.setVisitDurationMinutes(activity.getVisitDurationMinutes());
        res.setSequenceNumber(activity.getSequenceNumber());
        return res;
    }
}
