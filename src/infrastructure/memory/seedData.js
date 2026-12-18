function daysAgoIso(days) {
  const date = new Date(Date.now() - days * 86400000)
  return date.toISOString()
}

function daysAgoDate(days) {
  return daysAgoIso(days).slice(0, 10)
}

export function createSeedData() {
  const equipments = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      tagNumber: 'PMP-101',
      name: 'Centrifugal Feed Pump A',
      area: 'Utilities',
      createdAt: daysAgoIso(120),
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      tagNumber: 'CMP-204',
      name: 'Screw Air Compressor #2',
      area: 'Utilities',
      createdAt: daysAgoIso(110),
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      tagNumber: 'BLR-01',
      name: 'Steam Boiler Main Unit',
      area: 'Boiler House',
      createdAt: daysAgoIso(100),
    },
    {
      id: '11111111-1111-4111-8111-111111111104',
      tagNumber: 'CNV-302',
      name: 'Infeed Belt Conveyor Line A',
      area: 'Production Line A',
      createdAt: daysAgoIso(95),
    },
    {
      id: '11111111-1111-4111-8111-111111111105',
      tagNumber: 'MXR-110',
      name: 'High-Shear Mixing Tank',
      area: 'Production Line A',
      createdAt: daysAgoIso(85),
    },
    {
      id: '11111111-1111-4111-8111-111111111106',
      tagNumber: 'PCK-405',
      name: 'Carton Case Packer #1',
      area: 'Packaging',
      createdAt: daysAgoIso(70),
    },
  ]

  const jobs = [
    {
      id: '22222222-2222-4222-8222-222222222201',
      equipmentId: '11111111-1111-4111-8111-111111111101',
      title: 'Penggantian Mechanical Seal & Bearing DE',
      progress: 75,
      status: 'Dikerjakan',
      remarks: 'Alignment pompa dijadwalkan pukul 14:00',
      archivedToHistory: false,
      updatedAt: daysAgoIso(0),
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      equipmentId: '11111111-1111-4111-8111-111111111102',
      title: 'Penggantian Oil Separator & Filter Udara',
      progress: 25,
      status: 'Tunggu Part',
      remarks: 'Menunggu pengiriman oil separator kit dari vendor',
      archivedToHistory: false,
      updatedAt: daysAgoIso(1),
    },
    {
      id: '22222222-2222-4222-8222-222222222203',
      equipmentId: '11111111-1111-4111-8111-111111111104',
      title: 'Penyetelan Tension Belt & Penggantian Roller #4',
      progress: 100,
      status: 'Selesai',
      remarks: 'Running test 30 menit tanpa vibrasi berlebih',
      archivedToHistory: false,
      updatedAt: daysAgoIso(0),
    },
    {
      id: '22222222-2222-4222-8222-222222222204',
      equipmentId: '11111111-1111-4111-8111-111111111103',
      title: 'Kalibrasi Safety Valve & Pressure Gauge',
      progress: 50,
      status: 'Dikerjakan',
      remarks: 'Sedang uji tekanan hidrostatik',
      archivedToHistory: false,
      updatedAt: daysAgoIso(1),
    },
    {
      id: '22222222-2222-4222-8222-222222222205',
      equipmentId: '11111111-1111-4111-8111-111111111105',
      title: 'Inspeksi Gearbox & Kebocoran Seal Shaft',
      progress: 0,
      status: 'Tunggu Part',
      remarks: 'Seal radial stok kosong, perlu pengadaan',
      archivedToHistory: false,
      updatedAt: daysAgoIso(2),
    },
    {
      id: '22222222-2222-4222-8222-222222222206',
      equipmentId: '11111111-1111-4111-8111-111111111106',
      title: 'Tune-up Pneumatic Cylinder Gripper',
      progress: 100,
      status: 'Selesai',
      remarks: 'Sudah dipindahkan ke riwayat perawatan',
      archivedToHistory: true,
      updatedAt: daysAgoIso(2),
    },
  ]

  const bomItems = [
    {
      id: '33333333-3333-4333-8333-333333333301',
      equipmentId: '11111111-1111-4111-8111-111111111101',
      partNumber: 'SKF-6308-2RS',
      name: 'Deep Groove Ball Bearing',
      spec: '40x90x23 mm, Double Sealed',
      qty: 2,
      stockStatus: 'Tersedia',
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      equipmentId: '11111111-1111-4111-8111-111111111101',
      partNumber: 'BRG-MS-45A',
      name: 'Mechanical Seal Cartridge',
      spec: 'SiC/SiC Viton, Shaft 45mm',
      qty: 1,
      stockStatus: 'Menipis',
    },
    {
      id: '33333333-3333-4333-8333-333333333303',
      equipmentId: '11111111-1111-4111-8111-111111111102',
      partNumber: 'ATC-OSE-2901',
      name: 'Air/Oil Separator Element',
      spec: 'Max 13 bar, Spin-on Type',
      qty: 1,
      stockStatus: 'Kosong',
    },
    {
      id: '33333333-3333-4333-8333-333333333304',
      equipmentId: '11111111-1111-4111-8111-111111111102',
      partNumber: 'ATC-AF-1613',
      name: 'Intake Air Filter Cartridge',
      spec: 'Micron 5 um, Heavy Duty',
      qty: 2,
      stockStatus: 'Tersedia',
    },
    {
      id: '33333333-3333-4333-8333-333333333305',
      equipmentId: '11111111-1111-4111-8111-111111111103',
      partNumber: 'BLR-PG-16B',
      name: 'Bourdon Pressure Gauge',
      spec: '0-16 bar, 1/2" NPT Glycerin',
      qty: 2,
      stockStatus: 'Tersedia',
    },
    {
      id: '33333333-3333-4333-8333-333333333306',
      equipmentId: '11111111-1111-4111-8111-111111111103',
      partNumber: 'BLR-SV-250',
      name: 'Spring Safety Relief Valve',
      spec: 'Set 10.5 bar, DN25 Flange',
      qty: 1,
      stockStatus: 'Menipis',
    },
    {
      id: '33333333-3333-4333-8333-333333333307',
      equipmentId: '11111111-1111-4111-8111-111111111104',
      partNumber: 'CNV-RL-500',
      name: 'Idler Steel Roller',
      spec: 'Dia 60mm x Length 500mm',
      qty: 4,
      stockStatus: 'Tersedia',
    },
    {
      id: '33333333-3333-4333-8333-333333333308',
      equipmentId: '11111111-1111-4111-8111-111111111104',
      partNumber: 'CNV-BLT-PV2',
      name: 'PVC Conveyor Belt 2-Ply',
      spec: 'Width 500mm x 12m Endless',
      qty: 1,
      stockStatus: 'Menipis',
    },
    {
      id: '33333333-3333-4333-8333-333333333309',
      equipmentId: '11111111-1111-4111-8111-111111111105',
      partNumber: 'MXR-RS-5572',
      name: 'Radial Lip Shaft Seal',
      spec: '55x72x8 mm PTFE',
      qty: 2,
      stockStatus: 'Kosong',
    },
    {
      id: '33333333-3333-4333-8333-333333333310',
      equipmentId: '11111111-1111-4111-8111-111111111106',
      partNumber: 'SMC-CDQ2B-32',
      name: 'Compact Pneumatic Cylinder',
      spec: 'Bore 32mm, Stroke 50mm',
      qty: 2,
      stockStatus: 'Tersedia',
    },
  ]

  const repairHistories = [
    {
      id: '44444444-4444-4444-8444-444444444401',
      equipmentId: '11111111-1111-4111-8111-111111111101',
      repairDate: daysAgoDate(42),
      type: 'PM',
      problem: 'Pemeriksaan vibrasi rutin triwulanan',
      action: 'Pelumasan ulang coupling & pengecekan baut pondasi',
      pic: 'Budi Santoso',
      createdAt: daysAgoIso(42),
    },
    {
      id: '44444444-4444-4444-8444-444444444402',
      equipmentId: '11111111-1111-4111-8111-111111111101',
      repairDate: daysAgoDate(15),
      type: 'CM',
      problem: 'Rembesan halus pada gland packing',
      action: 'Kencangkan follower & jadwalkan penggantian mechanical seal',
      pic: 'Andi Pratama',
      createdAt: daysAgoIso(15),
    },
    {
      id: '44444444-4444-4444-8444-444444444403',
      equipmentId: '11111111-1111-4111-8111-111111111102',
      repairDate: daysAgoDate(30),
      type: 'PM',
      problem: 'Servis berkala 2000 jam operasi',
      action: 'Ganti oli kompresor & bersihkan cooler fins',
      pic: 'Rizky Hidayat',
      createdAt: daysAgoIso(30),
    },
    {
      id: '44444444-4444-4444-8444-444444444404',
      equipmentId: '11111111-1111-4111-8111-111111111103',
      repairDate: daysAgoDate(60),
      type: 'Breakdown',
      problem: 'Flame failure alarm saat start-up pagi',
      action: 'Bersihkan flame sensor photocell & setel ignition electrode',
      pic: 'Dedi Kurniawan',
      createdAt: daysAgoIso(60),
    },
    {
      id: '44444444-4444-4444-8444-444444444405',
      equipmentId: '11111111-1111-4111-8111-111111111104',
      repairDate: daysAgoDate(20),
      type: 'CM',
      problem: 'Belt tracking miring ke sisi operator',
      action: 'Setel ulang tail pulley & bersihkan material menumpuk',
      pic: 'Budi Santoso',
      createdAt: daysAgoIso(20),
    },
    {
      id: '44444444-4444-4444-8444-444444444406',
      equipmentId: '11111111-1111-4111-8111-111111111106',
      repairDate: daysAgoDate(2),
      type: 'PM',
      problem: 'Tune-up Pneumatic Cylinder Gripper',
      action: 'Ganti seal pneumatic & atur flow control valve',
      pic: 'Andi Pratama',
      createdAt: daysAgoIso(2),
    },
  ]

  const users = [
    {
      id: 'demo-admin-1',
      email: 'admin@maintplan.local',
      fullName: 'Admin MaintPlan',
      role: 'admin',
      isActive: true,
      password: 'admin123',
      createdAt: daysAgoIso(120),
    },
    {
      id: 'demo-planner-1',
      email: 'planner@maintplan.local',
      fullName: 'Budi Planner',
      role: 'planner',
      isActive: true,
      password: 'planner123',
      createdAt: daysAgoIso(90),
    },
  ]

  const settings = {
    allowSelfRegister: true,
    realtimeJobsEnabled: true,
  }

  return { users, settings, equipments, jobs, bomItems, repairHistories }
}
