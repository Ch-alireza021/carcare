INSERT INTO specialties (code, name_en, name_fa) VALUES
  ('engine', 'Engine mechanic', 'مکانیک موتور'),
  ('transmission', 'Transmission specialist', 'متخصص گیربکس'),
  ('electrical', 'Auto electrician', 'برق‌کار خودرو'),
  ('diagnostics', 'Automotive diagnostics', 'عیب‌یابی خودرو'),
  ('brakes', 'Brake specialist', 'متخصص ترمز'),
  ('suspension', 'Suspension specialist', 'متخصص جلوبندی'),
  ('air_conditioning', 'Air conditioning specialist', 'متخصص تهویه'),
  ('bodywork', 'Bodywork and paint', 'صافکاری و رنگ'),
  ('tires', 'Tire specialist', 'متخصص لاستیک'),
  ('battery', 'Battery specialist', 'متخصص باتری')
ON CONFLICT (code) DO NOTHING;
--> statement-breakpoint
INSERT INTO maintenance_types (code, name_en, name_fa) VALUES
  ('engine_oil', 'Engine oil', 'روغن موتور'),
  ('oil_filter', 'Oil filter', 'فیلتر روغن'),
  ('air_filter', 'Air filter', 'فیلتر هوا'),
  ('cabin_filter', 'Cabin filter', 'فیلتر کابین'),
  ('transmission_fluid', 'Transmission fluid', 'روغن گیربکس'),
  ('brake_fluid', 'Brake fluid', 'روغن ترمز'),
  ('coolant', 'Coolant', 'مایع خنک‌کننده'),
  ('timing_belt', 'Timing belt', 'تسمه تایم'),
  ('spark_plugs', 'Spark plugs', 'شمع موتور'),
  ('tire_rotation', 'Tire rotation', 'جابه‌جایی لاستیک‌ها')
ON CONFLICT (code) DO NOTHING;
