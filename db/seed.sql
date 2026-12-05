-- SÝNIGÖGN fyrir staðbundna þróun. Staðirnir eru skáldaðir og eiga ekki að fara í framleiðslu.

INSERT INTO places (slug, name, category_slug, city_id, address, website, description_json, price_json, verified_at, verified_note_json, status) VALUES
  ('synidaemi-hotel-hofn', 'Sýnidæmi: Hótel Höfn', 'accommodation', (SELECT id FROM cities WHERE slug='kaupmannahofn'), 'Dæmigata 1, 1000 København', NULL,
   '{"is":"Skáldað hótel til prófunar. Þrepalaus inngangur frá götu og tvö aðgengileg herbergi.","en":"Fictional hotel for testing. Step-free entrance from the street and two accessible rooms."}',
   '{"is":"Aðgengilegt herbergi frá um 1.200 DKK á nótt","en":"Accessible room from about DKK 1,200 per night"}',
   '2026-10-12', '{"is":"Björk heimsótti staðinn","en":"Björk visited in person"}', 'published'),
  ('synidaemi-kaffi-birki', 'Sýnidæmi: Kaffi Birki', 'food', (SELECT id FROM cities WHERE slug='reykjavik'), 'Prófunarstígur 2, 101 Reykjavík', NULL,
   '{"is":"Skáldað kaffihús. Rampur við inngang, en salernið er þröngt.","en":"Fictional café. Ramp at the entrance, but the toilet is narrow."}',
   '{}', '2026-09-03', '{"is":"Upplýsingar frá rekstraraðila","en":"Information from the operator"}', 'published'),
  ('synidaemi-safn', 'Sýnidæmi: Listasafnið', 'culture', (SELECT id FROM cities WHERE slug='kaupmannahofn'), NULL, NULL,
   '{"is":"Skáldað safn með lyftu milli allra hæða.","en":"Fictional museum with a lift to every floor."}',
   '{"is":"Frítt fyrir fylgdarmann","en":"Free for a companion"}', '2025-06-20', '{}', 'published');

INSERT INTO place_features (place_id, feature_key, value) VALUES
  (1, 'step_free_entrance', '1'), (1, 'automatic_door', '1'), (1, 'entrance_door_width', '110'),
  (1, 'lift', '1'), (1, 'lift_door_width', '90'), (1, 'lift_depth', '140'),
  (1, 'accessible_toilet', '1'), (1, 'accessible_rooms', '1'), (1, 'room_door_width', '90'),
  (1, 'bed_height', '52'), (1, 'space_beside_bed', '120'), (1, 'roll_in_shower', '1'),
  (1, 'shower_seat', '1'), (1, 'bathroom_grab_bars', '1'), (1, 'stroller_friendly', '1'),
  (2, 'step_free_entrance', '0'), (2, 'entrance_steps', '1'), (2, 'ramp', '1'),
  (2, 'entrance_door_width', '85'), (2, 'accessible_toilet', '0'), (2, 'toilet_door_width', '70'),
  (2, 'movable_seating', '1'), (2, 'stroller_friendly', '1'),
  (3, 'step_free_entrance', '1'), (3, 'lift', '1'), (3, 'all_areas_step_free', '1'),
  (3, 'accessible_toilet', '1'), (3, 'adult_changing', '1'), (3, 'wheelchair_loan', '1');

INSERT INTO place_features (place_id, feature_key, value, note_json) VALUES
  (2, 'ramp_details', '{"is":"Laus rampur sem starfsfólk leggur út, um 1:8","en":"Portable ramp put out by staff, about 1:8"}', '{}');

INSERT INTO stories (slug, title_json, excerpt_json, body_json, city_id, status, published_at) VALUES
  ('synidaemi-helgi-i-kaupmannahofn',
   '{"is":"Sýnidæmi: Helgi í Kaupmannahöfn","en":"Example: A weekend in Copenhagen"}',
   '{"is":"Skáldaður texti til prófunar á ferðasögum.","en":"Fictional text for testing travel stories."}',
   '{"is":"## Komið á staðinn\n\nÞetta er **sýnitexti**. Hér segir Björk frá ferðinni.\n\n- Flugvöllurinn var aðgengilegur\n- Lestin var með rampi","en":"## Arriving\n\nThis is **sample text**. Here Björk tells the story of the trip.\n\n- The airport was accessible\n- The train had a ramp"}',
   (SELECT id FROM cities WHERE slug='kaupmannahofn'), 'published', '2026-11-01');
