package com.tripnest;

import com.tripnest.entity.Destination;
import com.tripnest.repository.DestinationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * DataInitializer — seeds the destinations table after Spring context is fully
 * initialized (i.e., after the reviewed database schema is available).
 *
 * Uses ApplicationRunner (runs after CommandLineRunner in TripnestApplication).
 * The check for count() > 0 ensures idempotency — safe to run on every startup.
 * @Order(2) ensures it runs after TripnestApplication's role seeder (@Order(1) default).
 */
@Component
@RequiredArgsConstructor
@Slf4j
@Order(2)
public class DataInitializer implements ApplicationRunner {

    private final DestinationRepository destinationRepository;

    @Override
    public void run(ApplicationArguments args) {
        log.info("DataInitializer: adding any missing sample destinations...");

        List<Destination> seedDestinations = List.of(
            dest("Paris", "France", "Ile-de-France",
                "The City of Light, known for its art, fashion, gastronomy, and culture.",
                "Temperate oceanic", "April to June, September to November",
                "Eiffel Tower, Louvre Museum, Notre-Dame Cathedral, Champs-Elysees",
                48.8566, 2.3522, "culture,art,food,city",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/Tour_Eiffel_Wikimedia_Commons.jpg/960px-Tour_Eiffel_Wikimedia_Commons.jpg",
                "Benh Lieu Song (public domain)",
                "https://commons.wikimedia.org/wiki/File:Tour_Eiffel_Wikimedia_Commons.jpg"),

            dest("Bali", "Indonesia", "Bali",
                "A magical island of temples, rice paddies, beaches, and vibrant culture.",
                "Tropical", "April to October",
                "Ubud Monkey Forest, Tanah Lot Temple, Seminyak Beach, Mount Batur",
                -8.4095, 115.1889, "nature,beach,culture,adventure",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Bali%2C_Rice_fields%2C_Rice_terraces_in_East_Bali%2C_Indonesia.jpg/960px-Bali%2C_Rice_fields%2C_Rice_terraces_in_East_Bali%2C_Indonesia.jpg",
                "Vyacheslav Argenberg (CC BY 4.0)",
                "https://commons.wikimedia.org/wiki/File:Bali,_Rice_fields,_Rice_terraces_in_East_Bali,_Indonesia.jpg"),

            dest("Tokyo", "Japan", "Tokyo",
                "A fascinating blend of traditional temples and futuristic skyscrapers.",
                "Humid subtropical", "March to May, September to November",
                "Shibuya Crossing, Senso-ji Temple, Mount Fuji, Akihabara",
                35.6762, 139.6503, "culture,food,city,shopping",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Tokyo_from_the_29th_Floor.jpg/960px-Tokyo_from_the_29th_Floor.jpg",
                "Martin Lopatka (CC BY-SA 2.0)",
                "https://commons.wikimedia.org/wiki/File:Tokyo_from_the_29th_Floor.jpg"),

            dest("New York City", "United States", "New York",
                "The Big Apple — a global hub of finance, fashion, art, and entertainment.",
                "Humid continental", "April to June, September to November",
                "Statue of Liberty, Central Park, Times Square, Metropolitan Museum of Art",
                40.7128, -74.0060, "culture,city,art,food",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/New_York_Midtown_Skyline_at_night_-_Jan_2006_edit1.jpg/960px-New_York_Midtown_Skyline_at_night_-_Jan_2006_edit1.jpg",
                "Diliff (CC BY-SA 3.0)",
                "https://commons.wikimedia.org/wiki/File:New_York_Midtown_Skyline_at_night_-_Jan_2006_edit1.jpg"),

            dest("Dubai", "United Arab Emirates", "Dubai",
                "A futuristic desert city known for luxury shopping, ultramodern architecture, and lively nightlife.",
                "Desert", "November to April",
                "Burj Khalifa, Dubai Mall, Palm Jumeirah, Desert Safari",
                25.2048, 55.2708, "city,shopping,adventure,beach",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Dubai_skyline_unsplash.jpg/960px-Dubai_skyline_unsplash.jpg",
                "Robert Bock (CC0)",
                "https://commons.wikimedia.org/wiki/File:Dubai_skyline_unsplash.jpg"),

            dest("Rome", "Italy", "Lazio",
                "The Eternal City, overflowing with ancient history, Renaissance art, and amazing cuisine.",
                "Mediterranean", "April to June, September to October",
                "Colosseum, Vatican City, Trevi Fountain, Roman Forum",
                41.9028, 12.4964, "culture,history,art,food",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Colosseum_in_Rome-April_2007-1-_copie_2B.jpg/960px-Colosseum_in_Rome-April_2007-1-_copie_2B.jpg",
                "Diliff (CC BY-SA 2.5)",
                "https://commons.wikimedia.org/wiki/File:Colosseum_in_Rome-April_2007-1-_copie_2B.jpg"),

            dest("Santorini", "Greece", "South Aegean",
                "A breathtaking island famous for its white-washed buildings, blue-domed churches, and volcanic beaches.",
                "Mediterranean", "May to October",
                "Oia Village, Red Beach, Akrotiri Archaeological Site, Fira",
                36.3932, 25.4615, "beach,culture,nature",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Oia%2C_Santorini_-_view_of_the_village_01.jpg/960px-Oia%2C_Santorini_-_view_of_the_village_01.jpg",
                "Moataz1997 (CC BY-SA 4.0)",
                "https://commons.wikimedia.org/wiki/File:Oia,_Santorini_-_view_of_the_village_01.jpg"),

            dest("Maldives", "Maldives", "Maldives",
                "An archipelago of 1,000 coral islands, famous for turquoise waters and overwater bungalows.",
                "Tropical", "November to April",
                "Male City, Biyadhoo Island, Banana Reef, Maafushi Island",
                3.2028, 73.2207, "beach,nature,adventure",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ea/Maldives_beach%2C_woman%2C_2009.JPG/960px-Maldives_beach%2C_woman%2C_2009.JPG",
                "Ilya Sereda (CC BY 3.0)",
                "https://commons.wikimedia.org/wiki/File:Maldives_beach,_woman,_2009.JPG"),

            dest("Agra", "India", "Uttar Pradesh",
                "Home to the iconic Taj Mahal, one of the Seven Wonders of the World.",
                "Semi-arid", "October to March",
                "Taj Mahal, Agra Fort, Fatehpur Sikri, Mehtab Bagh",
                27.1767, 78.0081, "culture,history,architecture",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Taj_Mahal%2C_Agra%2C_India_edit2.jpg/960px-Taj_Mahal%2C_Agra%2C_India_edit2.jpg",
                "Yann and King of Hearts (CC BY-SA 4.0)",
                "https://commons.wikimedia.org/wiki/File:Taj_Mahal,_Agra,_India_edit2.jpg"),

            dest("Cape Town", "South Africa", "Western Cape",
                "A stunning coastal city with dramatic mountains, diverse culture, and world-class cuisine.",
                "Mediterranean", "November to March",
                "Table Mountain, Cape of Good Hope, Robben Island, V&A Waterfront",
                -33.9249, 18.4241, "nature,adventure,beach,food",
                "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/View_of_Table_Mountain_from_Signal_Hill_1.jpg/960px-View_of_Table_Mountain_from_Signal_Hill_1.jpg",
                "Mike Peel (CC BY-SA 4.0)",
                "https://commons.wikimedia.org/wiki/File:View_of_Table_Mountain_from_Signal_Hill_1.jpg")
        );

        int added = 0;
        for (Destination destination : seedDestinations) {
            if (!destinationRepository.existsByNameIgnoreCaseAndCountryIgnoreCase(
                    destination.getName(), destination.getCountry())) {
                destinationRepository.save(destination);
                added++;
            }
        }

        log.info("DataInitializer: added {} missing destinations; {} total found.",
                added, destinationRepository.count());
    }

    private Destination dest(String name, String country, String state, String description,
                              String climate, String bestTime, String attractions,
                              double latitude, double longitude, String categories,
                              String imageUrl, String imageAttribution, String imageSourceUrl) {
        Destination d = new Destination();
        d.setName(name);
        d.setCountry(country);
        d.setState(state);
        d.setDescription(description);
        d.setClimate(climate);
        d.setBestTimeToVisit(bestTime);
        d.setPopularAttractions(attractions);
        d.setLatitude(latitude);
        d.setLongitude(longitude);
        d.setCategories(categories);
        d.setImageUrl(imageUrl);
        d.setImageAttribution(imageAttribution);
        d.setImageSourceUrl(imageSourceUrl);
        return d;
    }
}
