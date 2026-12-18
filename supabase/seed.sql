-- Data contoh awal untuk MaintPlan (opsional)
insert into public.equipments (id, tag_number, name, area) values
  ('11111111-1111-4111-8111-111111111101', 'PMP-101', 'Centrifugal Feed Pump A', 'Utilities'),
  ('11111111-1111-4111-8111-111111111102', 'CMP-204', 'Screw Air Compressor #2', 'Utilities'),
  ('11111111-1111-4111-8111-111111111103', 'BLR-01', 'Steam Boiler Main Unit', 'Boiler House'),
  ('11111111-1111-4111-8111-111111111104', 'CNV-302', 'Infeed Belt Conveyor Line A', 'Production Line A'),
  ('11111111-1111-4111-8111-111111111105', 'MXR-110', 'High-Shear Mixing Tank', 'Production Line A'),
  ('11111111-1111-4111-8111-111111111106', 'PCK-405', 'Carton Case Packer #1', 'Packaging')
on conflict (tag_number) do nothing;

insert into public.jobs (equipment_id, title, progress, status, remarks, archived_to_history) values
  ('11111111-1111-4111-8111-111111111101', 'Penggantian Mechanical Seal & Bearing DE', 75, 'Dikerjakan', 'Alignment pompa dijadwalkan pukul 14:00', false),
  ('11111111-1111-4111-8111-111111111102', 'Penggantian Oil Separator & Filter Udara', 25, 'Tunggu Part', 'Menunggu pengiriman oil separator kit dari vendor', false),
  ('11111111-1111-4111-8111-111111111104', 'Penyetelan Tension Belt & Penggantian Roller #4', 100, 'Selesai', 'Running test 30 menit tanpa vibrasi berlebih', false),
  ('11111111-1111-4111-8111-111111111103', 'Kalibrasi Safety Valve & Pressure Gauge', 50, 'Dikerjakan', 'Sedang uji tekanan hidrostatik', false),
  ('11111111-1111-4111-8111-111111111105', 'Inspeksi Gearbox & Kebocoran Seal Shaft', 0, 'Tunggu Part', 'Seal radial stok kosong, perlu pengadaan', false),
  ('11111111-1111-4111-8111-111111111106', 'Tune-up Pneumatic Cylinder Gripper', 100, 'Selesai', 'Sudah dipindahkan ke riwayat perawatan', true);

insert into public.bom_items (equipment_id, part_number, name, spec, qty, stock_status) values
  ('11111111-1111-4111-8111-111111111101', 'SKF-6308-2RS', 'Deep Groove Ball Bearing', '40x90x23 mm, Double Sealed', 2, 'Tersedia'),
  ('11111111-1111-4111-8111-111111111101', 'BRG-MS-45A', 'Mechanical Seal Cartridge', 'SiC/SiC Viton, Shaft 45mm', 1, 'Menipis'),
  ('11111111-1111-4111-8111-111111111102', 'ATC-OSE-2901', 'Air/Oil Separator Element', 'Max 13 bar, Spin-on Type', 1, 'Kosong'),
  ('11111111-1111-4111-8111-111111111102', 'ATC-AF-1613', 'Intake Air Filter Cartridge', 'Micron 5 um, Heavy Duty', 2, 'Tersedia'),
  ('11111111-1111-4111-8111-111111111103', 'BLR-PG-16B', 'Bourdon Pressure Gauge', '0-16 bar, 1/2" NPT Glycerin', 2, 'Tersedia'),
  ('11111111-1111-4111-8111-111111111103', 'BLR-SV-250', 'Spring Safety Relief Valve', 'Set 10.5 bar, DN25 Flange', 1, 'Menipis'),
  ('11111111-1111-4111-8111-111111111104', 'CNV-RL-500', 'Idler Steel Roller', 'Dia 60mm x Length 500mm', 4, 'Tersedia'),
  ('11111111-1111-4111-8111-111111111104', 'CNV-BLT-PV2', 'PVC Conveyor Belt 2-Ply', 'Width 500mm x 12m Endless', 1, 'Menipis'),
  ('11111111-1111-4111-8111-111111111105', 'MXR-RS-5572', 'Radial Lip Shaft Seal', '55x72x8 mm PTFE', 2, 'Kosong'),
  ('11111111-1111-4111-8111-111111111106', 'SMC-CDQ2B-32', 'Compact Pneumatic Cylinder', 'Bore 32mm, Stroke 50mm', 2, 'Tersedia');

insert into public.repair_histories (equipment_id, repair_date, type, problem, action, pic) values
  ('11111111-1111-4111-8111-111111111101', current_date - 42, 'PM', 'Pemeriksaan vibrasi rutin triwulanan', 'Pelumasan ulang coupling & pengecekan baut pondasi', 'Budi Santoso'),
  ('11111111-1111-4111-8111-111111111101', current_date - 15, 'CM', 'Rembesan halus pada gland packing', 'Kencangkan follower & jadwalkan penggantian mechanical seal', 'Andi Pratama'),
  ('11111111-1111-4111-8111-111111111102', current_date - 30, 'PM', 'Servis berkala 2000 jam operasi', 'Ganti oli kompresor & bersihkan cooler fins', 'Rizky Hidayat'),
  ('11111111-1111-4111-8111-111111111103', current_date - 60, 'Breakdown', 'Flame failure alarm saat start-up pagi', 'Bersihkan flame sensor photocell & setel ignition electrode', 'Dedi Kurniawan'),
  ('11111111-1111-4111-8111-111111111104', current_date - 20, 'CM', 'Belt tracking miring ke sisi operator', 'Setel ulang tail pulley & bersihkan material menumpuk', 'Budi Santoso'),
  ('11111111-1111-4111-8111-111111111106', current_date - 2, 'PM', 'Tune-up Pneumatic Cylinder Gripper', 'Ganti seal pneumatic & atur flow control valve', 'Andi Pratama');
