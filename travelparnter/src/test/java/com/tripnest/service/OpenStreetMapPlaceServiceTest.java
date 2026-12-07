package com.tripnest.service;

import com.tripnest.dto.PlaceResponse;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.http.HttpMethod.GET;

class OpenStreetMapPlaceServiceTest {

    @Test
    void searchMapsActualNominatimFieldsAndCachesRepeatedUserSearches() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(org.hamcrest.Matchers.containsString("/search?")))
                .andExpect(method(GET))
                .andRespond(withSuccess("""
                        [
                          {
                            "osm_type": "node",
                            "osm_id": 12345,
                            "name": "Eiffel Tower",
                            "display_name": "Eiffel Tower, Paris, France",
                            "class": "tourism",
                            "type": "attraction",
                            "lat": "48.8584",
                            "lon": "2.2945",
                            "extratags": {
                              "description": "Iron lattice tower in Paris",
                              "image": "https://example.test/eiffel.jpg"
                            }
                          }
                        ]
                        """, MediaType.APPLICATION_JSON));
        OpenStreetMapPlaceService service = new OpenStreetMapPlaceService(
                builder, "https://nominatim.example.test/search", "TripNest/1.0");

        List<PlaceResponse> first = service.search("Eiffel Tower", null, null, null);
        List<PlaceResponse> cached = service.search("  eiffel   tower  ", null, null, null);

        assertEquals(1, first.size());
        assertEquals("node:12345", first.get(0).providerPlaceId());
        assertEquals("Eiffel Tower", first.get(0).name());
        assertEquals(48.8584, first.get(0).latitude());
        assertEquals(2.2945, first.get(0).longitude());
        assertEquals("https://example.test/eiffel.jpg", first.get(0).imageUrl());
        assertEquals(first, cached);
        server.verify();
    }

    @Test
    void nearbySearchDropsResultsOutsideRequestedRadius() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(org.hamcrest.Matchers.containsString("/search?")))
                .andRespond(withSuccess("""
                        [
                          {"osm_type":"node","osm_id":1,"name":"Nearby","display_name":"Nearby",
                           "class":"tourism","type":"attraction","lat":"12.9716","lon":"77.5946"},
                          {"osm_type":"node","osm_id":2,"name":"Far away","display_name":"Far away",
                           "class":"tourism","type":"attraction","lat":"19.0760","lon":"72.8777"}
                        ]
                        """, MediaType.APPLICATION_JSON));
        OpenStreetMapPlaceService service = new OpenStreetMapPlaceService(
                builder, "https://nominatim.example.test/search", "TripNest/1.0");

        List<PlaceResponse> results = service.search("museum", 12.9716, 77.5946, 10.0);

        assertEquals(1, results.size());
        assertEquals("Nearby", results.get(0).name());
        assertEquals(0.0, results.get(0).distanceKm());
        server.verify();
    }

    @Test
    void nearbySearchUsesDefaultViewboxRadiusWhenRadiusIsNull() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AtomicReference<String> requestedViewbox = new AtomicReference<>();
        server.expect(request -> requestedViewbox.set(queryParameter(request.getURI(), "viewbox")))
                .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));
        OpenStreetMapPlaceService service = new OpenStreetMapPlaceService(
                builder, "https://nominatim.example.test/search", "TripNest/1.0");

        service.search("museum", 0.0, 0.0, null);

        assertEquals("-0.18018018018018017,0.18018018018018017,"
                + "0.18018018018018017,-0.18018018018018017", requestedViewbox.get());
        server.verify();
    }

    @Test
    void nearbySearchUsesValidCustomRadiusForViewbox() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AtomicReference<String> requestedViewbox = new AtomicReference<>();
        server.expect(request -> requestedViewbox.set(queryParameter(request.getURI(), "viewbox")))
                .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));
        OpenStreetMapPlaceService service = new OpenStreetMapPlaceService(
                builder, "https://nominatim.example.test/search", "TripNest/1.0");

        service.search("museum", 0.0, 0.0, 5.0);

        assertEquals("-0.04504504504504504,0.04504504504504504,"
                + "0.04504504504504504,-0.04504504504504504", requestedViewbox.get());
        server.verify();
    }

    @Test
    void nearbySearchRejectsZeroNegativeAndOverLimitRadii() {
        RestClient.Builder builder = RestClient.builder();
        OpenStreetMapPlaceService service = new OpenStreetMapPlaceService(
                builder, "https://nominatim.example.test/search", "TripNest/1.0");

        assertBadRequest(() -> service.search("museum", 0.0, 0.0, 0.0));
        assertBadRequest(() -> service.search("museum", 0.0, 0.0, -1.0));
        assertBadRequest(() -> service.search("museum", 0.0, 0.0, 100.1));
    }

    @Test
    void placeSearchAllowsBothCoordinatesToBeOmittedButRejectsOnlyOne() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AtomicReference<String> requestedViewbox = new AtomicReference<>();
        server.expect(request -> requestedViewbox.set(queryParameter(request.getURI(), "viewbox")))
                .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));
        OpenStreetMapPlaceService service = new OpenStreetMapPlaceService(
                builder, "https://nominatim.example.test/search", "TripNest/1.0");

        service.search("museum", null, null, null);
        assertNull(requestedViewbox.get());
        assertBadRequest(() -> service.search("museum", 12.0, null, null));
        assertBadRequest(() -> service.search("museum", null, 77.0, null));
        server.verify();
    }

    @Test
    void upstreamNetworkFailureReturnsGatewayError() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(org.hamcrest.Matchers.containsString("/search?")))
                .andRespond(withException(new IOException("connection timed out")));
        OpenStreetMapPlaceService service = new OpenStreetMapPlaceService(
                builder, "https://nominatim.example.test/search", "TripNest/1.0");

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.search("Ooty, Tamil Nadu", null, null, null));

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        assertEquals("Place search is temporarily unavailable", exception.getReason());
        server.verify();
    }

    private static void assertBadRequest(Runnable action) {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class, action::run);
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    private static String queryParameter(URI uri, String name) {
        String query = URLDecoder.decode(uri.getRawQuery(), StandardCharsets.UTF_8);
        for (String parameter : query.split("&")) {
            int separator = parameter.indexOf('=');
            if (separator >= 0 && name.equals(parameter.substring(0, separator))) {
                return parameter.substring(separator + 1);
            }
        }
        return null;
    }
}
