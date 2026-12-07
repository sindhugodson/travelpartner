import axios from 'axios';
import authService from './auth.service';

const getAuthHeader = () => {
  const token = authService.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const getRecommendations = (request) =>
  axios.post('/api/ai/guide/recommendations', request, {
    headers: getAuthHeader(),
  }).then((response) => response.data);

export const searchPlaces = (params) =>
  axios.get('/api/places/search', {
    params,
    headers: getAuthHeader(),
  }).then((response) => response.data);

export const getSavedPlaces = () =>
  axios.get('/api/user/saved-places', {
    headers: getAuthHeader(),
  }).then((response) => response.data);

export const savePlace = (place) =>
  axios.post('/api/user/saved-places', place, {
    headers: getAuthHeader(),
  }).then((response) => response.data);

export const removeSavedPlace = (id) =>
  axios.delete(`/api/user/saved-places/${id}`, {
    headers: getAuthHeader(),
  });

export const getTripRoute = (tripId, dayNumber) =>
  axios.get(`/api/trips/${tripId}/route`, {
    params: dayNumber ? { dayNumber } : {},
    headers: getAuthHeader(),
  }).then((response) => response.data);

export const getBudgetPlanner = (tripId) =>
  axios.get(`/api/trips/${tripId}/budget/planner`, {
    headers: getAuthHeader(),
  }).then((response) => response.data);

export const generateItineraryDay = (tripId, itineraryId, request) =>
  axios.post(`/api/trips/${tripId}/itineraries/${itineraryId}/generate`, request, {
    headers: getAuthHeader(),
  }).then((response) => response.data);
