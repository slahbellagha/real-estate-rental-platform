-- ============================================================================
-- Ben Younes Immobilier — demo listings (optional)
-- Run after schema.sql to populate the home page. Demo listings have no owner,
-- so they can only be edited or removed by an administrator.
-- ============================================================================

insert into public.properties
  (title, type, location, rooms, toilets, description, images,
   price_day, price_week, price_month, price_longterm, status)
values
  ('S+2 Residence Les Berges du Lac', 'habitation', 'Tunis, Les Berges du Lac 2', 3, 2,
   'High-standard furnished apartment in the heart of Les Berges du Lac 2, close to offices, cafés and the lake promenade.',
   array['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&q=80'],
   150, 900, 3200, null, 'approved'),

  ('Seaside Villa with Private Pool', 'habitation', 'Hammamet, Yasmine', 4, 3,
   'Bright four-bedroom villa a few minutes from the beach, with a private pool, garden and covered terrace.',
   array['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&q=80'],
   450, 2800, null, null, 'approved'),

  ('Modern S+1 near Sidi Bou Said', 'habitation', 'La Marsa, Sidi Bou Said', 1, 1,
   'Cosy renovated apartment with a sea-view balcony, walking distance from the village and the marina.',
   array['https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&q=80'],
   90, 550, 1800, null, 'approved'),

  ('Family House with Garden', 'habitation', 'Sousse, Khezama', 3, 2,
   'Spacious family home in a quiet residential street, with a private garden and a garage.',
   array['https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200&q=80'],
   null, null, 1400, 15000, 'approved'),

  ('Ground Floor Commercial Shop', 'commerciale', 'Sousse, Avenue du 14 Janvier', 2, 1,
   'Exceptional street-level retail space with a large shop window, ideal for a franchise or boutique brand.',
   array['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&q=80'],
   null, null, 2500, 28000, 'approved'),

  ('Open-Plan Office Space', 'commerciale', 'Tunis, Centre Urbain Nord', 4, 2,
   'Turn-key 180 m² office with meeting rooms, fibre internet and underground parking.',
   array['https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&q=80'],
   null, null, 4800, 55000, 'approved');
