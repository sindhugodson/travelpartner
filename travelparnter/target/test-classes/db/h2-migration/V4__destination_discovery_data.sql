ALTER TABLE destinations ADD COLUMN state VARCHAR(100);
ALTER TABLE destinations ADD COLUMN information_source_url VARCHAR(500);
ALTER TABLE destinations ADD COLUMN image_attribution VARCHAR(255);
ALTER TABLE destinations ADD COLUMN image_source_url VARCHAR(500);

UPDATE destinations
SET state = COALESCE(state, 'Ile-de-France'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/Tour_Eiffel_Wikimedia_Commons.jpg/960px-Tour_Eiffel_Wikimedia_Commons.jpg'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Benh Lieu Song (public domain)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:Tour_Eiffel_Wikimedia_Commons.jpg'
        ELSE image_source_url END
WHERE LOWER(name) = 'paris' AND LOWER(country) = 'france';

UPDATE destinations
SET state = COALESCE(state, 'Bali'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Bali%2C_Rice_fields%2C_Rice_terraces_in_East_Bali%2C_Indonesia.jpg/960px-Bali%2C_Rice_fields%2C_Rice_terraces_in_East_Bali%2C_Indonesia.jpg'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Vyacheslav Argenberg (CC BY 4.0)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:Bali,_Rice_fields,_Rice_terraces_in_East_Bali,_Indonesia.jpg'
        ELSE image_source_url END
WHERE LOWER(name) = 'bali' AND LOWER(country) = 'indonesia';

UPDATE destinations
SET state = COALESCE(state, 'Tokyo'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Tokyo_from_the_29th_Floor.jpg/960px-Tokyo_from_the_29th_Floor.jpg'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Martin Lopatka (CC BY-SA 2.0)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:Tokyo_from_the_29th_Floor.jpg'
        ELSE image_source_url END
WHERE LOWER(name) = 'tokyo' AND LOWER(country) = 'japan';

UPDATE destinations
SET state = COALESCE(state, 'New York'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/New_York_Midtown_Skyline_at_night_-_Jan_2006_edit1.jpg/960px-New_York_Midtown_Skyline_at_night_-_Jan_2006_edit1.jpg'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Diliff (CC BY-SA 3.0)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:New_York_Midtown_Skyline_at_night_-_Jan_2006_edit1.jpg'
        ELSE image_source_url END
WHERE LOWER(name) = 'new york city' AND LOWER(country) = 'united states';

UPDATE destinations
SET state = COALESCE(state, 'Dubai'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Dubai_skyline_unsplash.jpg/960px-Dubai_skyline_unsplash.jpg'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Robert Bock (CC0)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:Dubai_skyline_unsplash.jpg'
        ELSE image_source_url END
WHERE LOWER(name) = 'dubai' AND LOWER(country) = 'united arab emirates';

UPDATE destinations
SET state = COALESCE(state, 'Lazio'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Colosseum_in_Rome-April_2007-1-_copie_2B.jpg/960px-Colosseum_in_Rome-April_2007-1-_copie_2B.jpg'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Diliff (CC BY-SA 2.5)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:Colosseum_in_Rome-April_2007-1-_copie_2B.jpg'
        ELSE image_source_url END
WHERE LOWER(name) = 'rome' AND LOWER(country) = 'italy';

UPDATE destinations
SET state = COALESCE(state, 'South Aegean'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Oia%2C_Santorini_-_view_of_the_village_01.jpg/960px-Oia%2C_Santorini_-_view_of_the_village_01.jpg'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Moataz1997 (CC BY-SA 4.0)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:Oia,_Santorini_-_view_of_the_village_01.jpg'
        ELSE image_source_url END
WHERE LOWER(name) = 'santorini' AND LOWER(country) = 'greece';

UPDATE destinations
SET state = COALESCE(state, 'Maldives'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ea/Maldives_beach%2C_woman%2C_2009.JPG/960px-Maldives_beach%2C_woman%2C_2009.JPG'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Ilya Sereda (CC BY 3.0)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:Maldives_beach,_woman,_2009.JPG'
        ELSE image_source_url END
WHERE LOWER(name) = 'maldives' AND LOWER(country) = 'maldives';

UPDATE destinations
SET state = COALESCE(state, 'Uttar Pradesh'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Taj_Mahal%2C_Agra%2C_India_edit2.jpg/960px-Taj_Mahal%2C_Agra%2C_India_edit2.jpg'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Yann and King of Hearts (CC BY-SA 4.0)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:Taj_Mahal,_Agra,_India_edit2.jpg'
        ELSE image_source_url END
WHERE LOWER(name) = 'agra' AND LOWER(country) = 'india';

UPDATE destinations
SET state = COALESCE(state, 'Western Cape'),
    image_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/View_of_Table_Mountain_from_Signal_Hill_1.jpg/960px-View_of_Table_Mountain_from_Signal_Hill_1.jpg'
        ELSE image_url END,
    image_attribution = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'Mike Peel (CC BY-SA 4.0)' ELSE image_attribution END,
    image_source_url = CASE WHEN image_url IS NULL OR image_url = ''
        THEN 'https://commons.wikimedia.org/wiki/File:View_of_Table_Mountain_from_Signal_Hill_1.jpg'
        ELSE image_source_url END
WHERE LOWER(name) = 'cape town' AND LOWER(country) = 'south africa';

INSERT INTO destinations (
    name, country, state, description, best_time_to_visit, popular_attractions,
    latitude, longitude, categories, image_url, information_source_url,
    image_attribution, image_source_url
)
SELECT 'Kerala', 'India', 'Kerala',
       'A southwestern state known for its backwaters, coastal heritage, forests and Western Ghats hill country.',
       NULL, 'Munnar, Fort Kochi, Athirappilly Falls, Padmanabhaswamy Temple',
       10.3528744, 76.5120396, 'nature,heritage,coast',
       'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Kerala_backwaters%2C_Houseboats%2C_India.jpg/960px-Kerala_backwaters%2C_Houseboats%2C_India.jpg',
       'https://www.incredibleindia.gov.in/en/kerala',
       'Vyacheslav Argenberg (CC BY 4.0)',
       'https://commons.wikimedia.org/wiki/File:Kerala_backwaters,_Houseboats,_India.jpg'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE LOWER(name) = 'kerala' AND LOWER(country) = 'india');

INSERT INTO destinations (
    name, country, state, description, best_time_to_visit, popular_attractions,
    latitude, longitude, categories, image_url, information_source_url,
    image_attribution, image_source_url
)
SELECT 'Ooty', 'India', 'Tamil Nadu',
       'A Nilgiri hill station known for tea estates, gardens and the heritage Nilgiri Mountain Railway.',
       'March to June', 'Government Botanical Garden, Ooty Lake, Pine Forest, Doddabetta',
       11.4126769, 76.7030504, 'nature,heritage',
       'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/East_Club_Hill_Ooty_Aug25_A7CR_07243.jpg/960px-East_Club_Hill_Ooty_Aug25_A7CR_07243.jpg',
       'https://www.tamilnadutourism.tn.gov.in/destinations/ooty',
       'Timothy A. Gonsalves (CC BY-SA 4.0)',
       'https://commons.wikimedia.org/wiki/File:East_Club_Hill_Ooty_Aug25_A7CR_07243.jpg'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE LOWER(name) = 'ooty' AND LOWER(country) = 'india');

INSERT INTO destinations (
    name, country, state, description, best_time_to_visit, popular_attractions,
    latitude, longitude, categories, image_url, information_source_url,
    image_attribution, image_source_url
)
SELECT 'Chennai', 'India', 'Tamil Nadu',
       'Tamil Nadu''s coastal capital, known for its heritage, arts and culture along the Bay of Bengal.',
       'November to February', 'Marina Beach, Kapaleeshwarar Temple, Fort St. George, Guindy National Park',
       13.0800915, 80.2807978, 'city,heritage,coast',
       'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/MGR_Memorial%2C_Marina_Beach.jpg/960px-MGR_Memorial%2C_Marina_Beach.jpg',
       'https://www.tamilnadutourism.tn.gov.in/destinations/chennai',
       'Dey.sandip (CC BY-SA 4.0)',
       'https://commons.wikimedia.org/wiki/File:MGR_Memorial,_Marina_Beach.jpg'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE LOWER(name) = 'chennai' AND LOWER(country) = 'india');

INSERT INTO destinations (
    name, country, state, description, best_time_to_visit, popular_attractions,
    latitude, longitude, categories, image_url, information_source_url,
    image_attribution, image_source_url
)
SELECT 'Madurai', 'India', 'Tamil Nadu',
       'An historic city centered on the Meenakshi-Sundareswarar Temple and known for its cultural heritage.',
       'December to February', 'Meenakshi-Sundareswarar Temple, Gandhi Memorial Museum, Koodal Azhagar Temple, Thirumalai Nayakkar Palace',
       9.9261153, 78.1140983, 'heritage,culture',
       'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Gopuram_Madurai.jpg/960px-Gopuram_Madurai.jpg',
       'https://www.tamilnadutourism.tn.gov.in/destinations/madurai',
       'Bernard Gagnon (CC BY-SA 3.0)',
       'https://commons.wikimedia.org/wiki/File:Gopuram_Madurai.jpg'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE LOWER(name) = 'madurai' AND LOWER(country) = 'india');

INSERT INTO destinations (
    name, country, state, description, best_time_to_visit, popular_attractions,
    latitude, longitude, categories, image_url, information_source_url,
    image_attribution, image_source_url
)
SELECT 'Kodaikanal', 'India', 'Tamil Nadu',
       'A Palani Hills retreat known for forested slopes, waterfalls, viewpoints and a central lake.',
       'April to June', 'Kodaikanal Lake, Berijam Lake, Pine Forest, Guna Caves',
       10.233712, 77.4919719, 'nature,outdoors',
       'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Kodaikanal_Lake%2C_Tamil_Nadu%2C_India.jpg/960px-Kodaikanal_Lake%2C_Tamil_Nadu%2C_India.jpg',
       'https://www.tamilnadutourism.tn.gov.in/destinations/kodaikanal',
       'Sinash (CC BY-SA 4.0)',
       'https://commons.wikimedia.org/wiki/File:Kodaikanal_Lake,_Tamil_Nadu,_India.jpg'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE LOWER(name) = 'kodaikanal' AND LOWER(country) = 'india');

INSERT INTO destinations (
    name, country, state, description, best_time_to_visit, popular_attractions,
    latitude, longitude, categories, image_url, information_source_url,
    image_attribution, image_source_url
)
SELECT 'Munnar', 'India', 'Kerala',
       'A hill region in Idukki known for tea plantations, misty valleys and protected Western Ghats biodiversity.',
       'December to February', 'Eravikulam National Park, Mattupetty Dam, Top Station, Kannan Devan Tea Museum',
       10.0869959, 77.0600915, 'nature,tea,heritage',
       'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Munnar_-_Tea_Plantations.jpg/960px-Munnar_-_Tea_Plantations.jpg',
       'https://www.incredibleindia.gov.in/en/kerala/munnar',
       'Ingo Mehling (CC BY-SA 4.0)',
       'https://commons.wikimedia.org/wiki/File:Munnar_-_Tea_Plantations.jpg'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE LOWER(name) = 'munnar' AND LOWER(country) = 'india');

INSERT INTO destinations (
    name, country, state, description, best_time_to_visit, popular_attractions,
    latitude, longitude, categories, image_url, information_source_url,
    image_attribution, image_source_url
)
SELECT 'Goa', 'India', 'Goa',
       'A west-coast state combining Arabian Sea beaches, historic churches and forts, and Konkani-influenced culture.',
       NULL, 'Baga Beach, Palolem Beach, Fort Aguada, Basilica of Bom Jesus',
       15.3004543, 74.0855134, 'coast,heritage,nature',
       'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Mandrem_Beach_and_Mandrem_River%2C_Mandrem%2C_Goa%2C_India_%28edit%29.jpg/960px-Mandrem_Beach_and_Mandrem_River%2C_Mandrem%2C_Goa%2C_India_%28edit%29.jpg',
       'https://www.incredibleindia.gov.in/en/goa/goa',
       'Vyacheslav Argenberg and UnpetitproleX (CC BY 4.0)',
       'https://commons.wikimedia.org/wiki/File:Mandrem_Beach_and_Mandrem_River,_Mandrem,_Goa,_India_(edit).jpg'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE LOWER(name) = 'goa' AND LOWER(country) = 'india');

INSERT INTO destinations (
    name, country, state, description, best_time_to_visit, popular_attractions,
    latitude, longitude, categories, image_url, information_source_url,
    image_attribution, image_source_url
)
SELECT 'Manali', 'India', 'Himachal Pradesh',
       'A Himalayan town in the Beas valley known for mountain scenery, temples and outdoor trails.',
       NULL, 'Hidimba Devi Temple, Vashisht Temple, Solang Nallah, Brighu Lake',
       32.2454608, 77.1872926, 'nature,heritage,outdoors',
       'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Yaks_on_Manali%2C_Himachal_Pradesh.jpg/960px-Yaks_on_Manali%2C_Himachal_Pradesh.jpg',
       'https://www.incredibleindia.gov.in/en/himachal-pradesh/manali',
       'Shameer Thajudeen (CC BY-SA 4.0)',
       'https://commons.wikimedia.org/wiki/File:Yaks_on_Manali,_Himachal_Pradesh.jpg'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE LOWER(name) = 'manali' AND LOWER(country) = 'india');
