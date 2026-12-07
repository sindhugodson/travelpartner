package com.tripnest.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertTrue;

class TripRequestValidationTest {

    private static ValidatorFactory validatorFactory;
    private static Validator validator;

    @BeforeAll
    static void setUpValidator() {
        validatorFactory = Validation.buildDefaultValidatorFactory();
        validator = validatorFactory.getValidator();
    }

    @AfterAll
    static void closeValidatorFactory() {
        validatorFactory.close();
    }

    @Test
    void rejectsNegativeBudgetAndZeroTravelers() {
        TripRequest request = validRequest();
        request.setBudget(new BigDecimal("-0.01"));
        request.setNumberOfTravelers(0);

        var violations = validator.validate(request);

        assertTrue(violations.stream().anyMatch(violation -> violation.getPropertyPath().toString().equals("budget")));
        assertTrue(violations.stream()
                .anyMatch(violation -> violation.getPropertyPath().toString().equals("numberOfTravelers")));
    }

    @Test
    void rejectsTripFieldsLongerThanDatabaseColumns() {
        TripRequest request = validRequest();
        request.setTitle("x".repeat(101));
        request.setDestination("x".repeat(151));

        var violations = validator.validate(request);

        assertTrue(violations.stream().anyMatch(violation -> violation.getPropertyPath().toString().equals("title")));
        assertTrue(violations.stream()
                .anyMatch(violation -> violation.getPropertyPath().toString().equals("destination")));
    }

    private static TripRequest validRequest() {
        TripRequest request = new TripRequest();
        request.setTitle("Trip");
        request.setDestination("Paris");
        return request;
    }
}
