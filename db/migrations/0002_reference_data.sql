-- Grunngögn: flokkar, aðgengisþættir og nokkur lönd og borgir.
-- Björk getur bætt við löndum og borgum í stjórnborðinu.

INSERT INTO categories (slug, name_json, sort) VALUES
  ('accommodation', '{"is":"Hótel og gisting","en":"Hotels and accommodation"}', 10),
  ('food',          '{"is":"Veitingastaðir og kaffihús","en":"Restaurants and cafés"}', 20),
  ('attraction',    '{"is":"Ferðamannastaðir og afþreying","en":"Attractions and activities"}', 30),
  ('culture',       '{"is":"Söfn og menning","en":"Museums and culture"}', 40),
  ('transport',     '{"is":"Samgöngur og þjónusta","en":"Transport and services"}', 50);

INSERT INTO feature_groups (key, label_json, sort) VALUES
  ('arrival',  '{"is":"Komið á staðinn","en":"Getting there"}', 10),
  ('entrance', '{"is":"Inngangur","en":"Entrance"}', 20),
  ('inside',   '{"is":"Innandyra","en":"Inside"}', 30),
  ('toilet',   '{"is":"Salerni","en":"Toilet"}', 40),
  ('room',     '{"is":"Hótelherbergi","en":"Hotel room"}', 50),
  ('bathroom', '{"is":"Baðaðstaða","en":"Bathroom"}', 60),
  ('other',    '{"is":"Annað","en":"Other"}', 70);

INSERT INTO features (key, group_key, type, unit, label_json, help_json, filter, sort) VALUES
  ('accessible_parking', 'arrival', 'bool', NULL, '{"is":"Bílastæði fyrir hreyfihamlaða","en":"Accessible parking"}', NULL, 'bool', 10),
  ('parking_distance', 'arrival', 'number', 'm', '{"is":"Fjarlægð frá bílastæði að inngangi","en":"Distance from parking to entrance"}', NULL, NULL, 20),
  ('accessible_transit', 'arrival', 'bool', NULL, '{"is":"Aðgengilegar almenningssamgöngur í nágrenninu","en":"Accessible public transport nearby"}', NULL, NULL, 30),
  ('arrival_surface', 'arrival', 'text', NULL, '{"is":"Yfirborð að inngangi","en":"Surface to the entrance"}', '{"is":"T.d. malbik, hellur, möl","en":"E.g. asphalt, paving, gravel"}', NULL, 40),

  ('step_free_entrance', 'entrance', 'bool', NULL, '{"is":"Þrepalaus inngangur","en":"Step-free entrance"}', '{"is":"Engin þrep eða þröskuldar yfir 2 cm","en":"No steps or thresholds over 2 cm"}', 'bool', 10),
  ('entrance_steps', 'entrance', 'number', 'stk', '{"is":"Fjöldi þrepa við inngang","en":"Number of steps at entrance"}', NULL, 'max', 20),
  ('ramp', 'entrance', 'bool', NULL, '{"is":"Rampur","en":"Ramp"}', NULL, 'bool', 30),
  ('ramp_details', 'entrance', 'text', NULL, '{"is":"Lýsing á rampi","en":"Ramp details"}', '{"is":"T.d. halli, lengd, handrið","en":"E.g. gradient, length, handrails"}', NULL, 40),
  ('entrance_door_width', 'entrance', 'number', 'cm', '{"is":"Breidd inngangshurðar","en":"Entrance door width"}', '{"is":"Frí breidd þegar hurð er opin","en":"Clear width when the door is open"}', 'min', 50),
  ('automatic_door', 'entrance', 'bool', NULL, '{"is":"Sjálfvirk hurð","en":"Automatic door"}', NULL, 'bool', 60),
  ('threshold_height', 'entrance', 'number', 'cm', '{"is":"Hæð þröskulds","en":"Threshold height"}', NULL, NULL, 70),

  ('lift', 'inside', 'bool', NULL, '{"is":"Lyfta","en":"Lift / elevator"}', NULL, 'bool', 10),
  ('lift_door_width', 'inside', 'number', 'cm', '{"is":"Breidd lyftudyra","en":"Lift door width"}', NULL, NULL, 20),
  ('lift_depth', 'inside', 'number', 'cm', '{"is":"Dýpt lyftu","en":"Lift depth"}', NULL, NULL, 30),
  ('all_areas_step_free', 'inside', 'bool', NULL, '{"is":"Öll almenn rými þrepalaus","en":"All public areas step-free"}', NULL, 'bool', 40),
  ('narrowest_door', 'inside', 'number', 'cm', '{"is":"Þrengsta hurð innandyra","en":"Narrowest door inside"}', NULL, 'min', 50),
  ('turning_space', 'inside', 'bool', NULL, '{"is":"Snúningsrými fyrir hjólastól (150 cm)","en":"Wheelchair turning space (150 cm)"}', NULL, NULL, 60),
  ('table_height', 'inside', 'number', 'cm', '{"is":"Hæð borða","en":"Table height"}', NULL, NULL, 70),
  ('movable_seating', 'inside', 'bool', NULL, '{"is":"Lausir stólar (hægt að færa)","en":"Movable seating"}', NULL, NULL, 80),

  ('accessible_toilet', 'toilet', 'bool', NULL, '{"is":"Aðgengilegt salerni","en":"Accessible toilet"}', NULL, 'bool', 10),
  ('toilet_door_width', 'toilet', 'number', 'cm', '{"is":"Breidd salernishurðar","en":"Toilet door width"}', NULL, NULL, 20),
  ('toilet_grab_bars', 'toilet', 'bool', NULL, '{"is":"Stuðningsslár","en":"Grab bars"}', NULL, NULL, 30),
  ('toilet_side_transfer', 'toilet', 'text', NULL, '{"is":"Hliðarfærsla","en":"Side transfer"}', '{"is":"T.d. pláss vinstra megin, 90 cm","en":"E.g. space on the left, 90 cm"}', NULL, 40),
  ('toilet_seat_height', 'toilet', 'number', 'cm', '{"is":"Hæð salernissetu","en":"Toilet seat height"}', NULL, NULL, 50),
  ('adult_changing', 'toilet', 'bool', NULL, '{"is":"Skiptiaðstaða fyrir fullorðna","en":"Adult changing facilities"}', NULL, 'bool', 60),
  ('baby_changing', 'toilet', 'bool', NULL, '{"is":"Skiptiborð fyrir börn","en":"Baby changing table"}', NULL, NULL, 70),

  ('accessible_rooms', 'room', 'bool', NULL, '{"is":"Aðgengileg herbergi","en":"Accessible rooms"}', NULL, 'bool', 10),
  ('room_door_width', 'room', 'number', 'cm', '{"is":"Breidd herbergishurðar","en":"Room door width"}', NULL, NULL, 20),
  ('bed_height', 'room', 'number', 'cm', '{"is":"Hæð rúms","en":"Bed height"}', NULL, NULL, 30),
  ('space_beside_bed', 'room', 'number', 'cm', '{"is":"Rými við hlið rúms","en":"Space beside the bed"}', NULL, NULL, 40),
  ('hoist_available', 'room', 'bool', NULL, '{"is":"Lyftari til staðar eða til leigu","en":"Hoist available or for hire"}', NULL, NULL, 50),

  ('roll_in_shower', 'bathroom', 'bool', NULL, '{"is":"Þrepalaus sturta","en":"Roll-in shower"}', NULL, 'bool', 10),
  ('shower_seat', 'bathroom', 'bool', NULL, '{"is":"Sturtustóll eða sturtusæti","en":"Shower chair or seat"}', NULL, NULL, 20),
  ('bathroom_grab_bars', 'bathroom', 'bool', NULL, '{"is":"Stuðningsslár á baði","en":"Bathroom grab bars"}', NULL, NULL, 30),
  ('sink_knee_clearance', 'bathroom', 'bool', NULL, '{"is":"Hægt að fara undir vask","en":"Knee clearance under sink"}', NULL, NULL, 40),
  ('bathtub', 'bathroom', 'bool', NULL, '{"is":"Baðkar","en":"Bathtub"}', NULL, NULL, 50),

  ('stroller_friendly', 'other', 'bool', NULL, '{"is":"Hentar barnavögnum","en":"Pushchair friendly"}', NULL, 'bool', 10),
  ('wheelchair_loan', 'other', 'bool', NULL, '{"is":"Hjólastóll til láns","en":"Wheelchair to borrow"}', NULL, NULL, 20),
  ('staff_assistance', 'other', 'bool', NULL, '{"is":"Starfsfólk getur aðstoðað","en":"Staff can assist"}', NULL, NULL, 30),
  ('assistance_dogs', 'other', 'bool', NULL, '{"is":"Hjálparhundar velkomnir","en":"Assistance dogs welcome"}', NULL, NULL, 40),
  ('hearing_loop', 'other', 'bool', NULL, '{"is":"Tónmöskvi","en":"Hearing loop"}', NULL, NULL, 50),
  ('accessible_activities', 'other', 'text', NULL, '{"is":"Aðgengileg afþreying","en":"Accessible activities"}', '{"is":"Hvaða afþreyingu er hægt að taka þátt í","en":"Which activities can be joined"}', NULL, 60);

INSERT INTO countries (code, name_json) VALUES
  ('IS', '{"is":"Ísland","en":"Iceland"}'),
  ('DK', '{"is":"Danmörk","en":"Denmark"}'),
  ('NO', '{"is":"Noregur","en":"Norway"}'),
  ('SE', '{"is":"Svíþjóð","en":"Sweden"}'),
  ('ES', '{"is":"Spánn","en":"Spain"}'),
  ('GB', '{"is":"Bretland","en":"United Kingdom"}');

INSERT INTO cities (country_code, slug, name_json) VALUES
  ('IS', 'reykjavik', '{"is":"Reykjavík","en":"Reykjavík"}'),
  ('IS', 'akureyri', '{"is":"Akureyri","en":"Akureyri"}'),
  ('DK', 'kaupmannahofn', '{"is":"Kaupmannahöfn","en":"Copenhagen"}'),
  ('NO', 'oslo', '{"is":"Ósló","en":"Oslo"}'),
  ('SE', 'stokkholmur', '{"is":"Stokkhólmur","en":"Stockholm"}'),
  ('ES', 'barcelona', '{"is":"Barcelona","en":"Barcelona"}'),
  ('GB', 'london', '{"is":"London","en":"London"}');

INSERT INTO pages (slug, title_json, body_json) VALUES
  ('about', '{"is":"Um Heim Bjarkar","en":"About Heimur Bjarkar"}',
   '{"is":"Ég heiti Björk. Ég fæddist með CP og hef notað hjólastól alla ævi. Ég elska að ferðast, en það tekur ótal klukkustundir að finna áreiðanlegar upplýsingar um aðgengi.\n\nHeimur Bjarkar safnar þessum upplýsingum á einn stað, fyrir alla: fólk í hjólastól, með göngugrind eða hækjur, foreldra með barnavagn og alla sem vilja vita hvað bíður þeirra.\n\n**Heimurinn á að vera fyrir alla og upplýsingar um aðgengi eiga að vera aðgengilegar öllum.**","en":"My name is Björk. I was born with cerebral palsy and have used a wheelchair all my life. I love to travel, but finding reliable accessibility information takes countless hours.\n\nHeimur Bjarkar gathers this information in one place, for everyone: wheelchair users, people with walkers or crutches, parents with pushchairs and anyone who wants to know what to expect.\n\n**The world should be for everyone, and accessibility information should be accessible to all.**"}'),
  ('privacy', '{"is":"Persónuvernd","en":"Privacy"}',
   '{"is":"Drög: Björk þarf að yfirfara þennan texta.\n\nVið söfnum aðeins þeim upplýsingum sem þú sendir okkur í gegnum eyðublaðið. Nafn og netfang eru valfrjáls og eru aðeins notuð til að hafa samband vegna innsendingarinnar. Þau eru aldrei birt.\n\nVefurinn notar enga rakningu og engar vafrakökur nema eina nauðsynlega köku fyrir innskráningu í stjórnborð.","en":"Draft: Björk needs to review this text.\n\nWe only collect the information you send us through the form. Name and email are optional and are only used to contact you about your submission. They are never published.\n\nThe site uses no tracking and no cookies except one essential cookie for admin login."}'),
  ('accessibility', '{"is":"Aðgengisyfirlýsing","en":"Accessibility statement"}',
   '{"is":"Heimur Bjarkar stefnir að því að uppfylla WCAG 2.2, stig AA. Ef þú rekst á hindrun á vefnum, láttu okkur vita í gegnum eyðublaðið.","en":"Heimur Bjarkar aims to meet WCAG 2.2 level AA. If you encounter a barrier on this site, please let us know through the form."}');
