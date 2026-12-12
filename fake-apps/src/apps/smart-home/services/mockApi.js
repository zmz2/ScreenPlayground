import { createSessionRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

function wait (min = 180, max = 320) {
  const delay = randomInt(min, max, sessionRng)
  return new Promise(resolve => setTimeout(resolve, delay))
}

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function mulberry32 (seed = 1) {
  let t = Number(seed) >>> 0
  return () => {
    t += 0x6D_2B_79_F5
    let n = t
    n = Math.imul(n ^ (n >>> 15), n | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4_294_967_296
  }
}

function pick (list = [], rng = Math.random) {
  if (!Array.isArray(list) || list.length === 0) {
    return null
  }
  return list[Math.floor(rng() * list.length)]
}

function makeId (prefix = 'smart-home') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

const householdProfiles = [
  {
    id: 'loft-evening',
    householdLabel: 'Pine Tower No.8',
    focusLabel: 'Evening Return Energy Saving Mode',
    ambientLine: 'Entryway and living room are key areas tonight. Prioritize checking lights, door lock, and theater linkage.',
    guideLine: 'Good for handling evening return lighting, AV scenes, and door alerts first.',
    currentMode: 'Evening Return Warmup',
    weatherLine: 'Outdoor 11°C, cloudy, recommend closing curtains early at night.',
    accent: '#1f6f5f',
  },
  {
    id: 'family-rain',
    householdLabel: 'Lanxi Three-BR',
    focusLabel: 'Rainy Day Security Mode',
    ambientLine: 'Kitchen, balcony, and hallway sensors are more sensitive. Alerts and energy fluctuations will be more noticeable.',
    guideLine: 'Good for handling water leak, doors/windows, and dehumidification scenes first.',
    currentMode: 'Rainy Day Guard',
    weatherLine: 'Outdoor 18°C, light rain, recommend maintaining dehumidification with door/window linkage.',
    accent: '#28536b',
  },
  {
    id: 'villa-weekend',
    householdLabel: 'Fir Bay Weekend House',
    focusLabel: 'Whole House Comfort Mode',
    ambientLine: 'Family members are scattered now. Room-by-room control is better than whole-house blanket control.',
    guideLine: 'Good for checking room heat, automation priority, and shared permissions first.',
    currentMode: 'Weekend at Home',
    weatherLine: 'Outdoor 24°C, sunny, recommend living room ventilation, bedroom temp fine-tuning.',
    accent: '#9a5c2f',
  },
  {
    id: 'studio-night',
    householdLabel: 'Starlight Studio Apt',
    focusLabel: 'Night Patrol Quiet Mode',
    ambientLine: 'Total device count is low, but each action significantly impacts energy consumption and quiet hours experience.',
    guideLine: 'Good for checking theater scene, quiet hours, and favorite devices first.',
    currentMode: 'Night Silent',
    weatherLine: 'Outdoor 14°C, breeze, recommend AC to maintain light load.',
    accent: '#6b5b95',
  },
]

const roomBlueprints = [
  {
    id: 'living',
    name: 'Living Room',
    alias: 'Common Area',
    note: 'Handles welcome, AV, and guest entertaining scenes.',
    deviceTypes: ['light', 'curtain', 'speaker', 'camera'],
  },
  {
    id: 'bedroom',
    name: 'Bedroom',
    alias: 'Rest Area',
    note: 'Focus on temperature, sleep lights, and quiet hours.',
    deviceTypes: ['light', 'ac', 'humidifier', 'sensor'],
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    alias: 'Wet Area',
    note: 'Focus on smoke, water leak, and outlet load.',
    deviceTypes: ['light', 'plug', 'sensor', 'purifier'],
  },
  {
    id: 'entry',
    name: 'Hallway',
    alias: 'Entryway',
    note: 'Handles door lock, home arriving and leaving linkage.',
    deviceTypes: ['lock', 'light', 'sensor'],
  },
  {
    id: 'study',
    name: 'Study',
    alias: 'Focus Area',
    note: 'Prioritizes desk lighting, outlets, and focus automation.',
    deviceTypes: ['light', 'plug', 'speaker'],
  },
]

const deviceTemplates = {
  light: {
    label: 'Light',
    unit: '%',
    min: 0,
    max: 100,
    step: 5,
    adjustable: true,
    wattMin: 4,
    wattMax: 18,
    standby: 0.3,
    levelOn: [28, 92],
    levelOff: 0,
    names: ['Main Light', 'Ambient Light', 'Floor Lamp', 'Track Light', 'Reading Light'],
  },
  curtain: {
    label: 'Curtain',
    unit: '%',
    min: 0,
    max: 100,
    step: 5,
    adjustable: true,
    wattMin: 2,
    wattMax: 8,
    standby: 0.2,
    levelOn: [10, 100],
    levelOff: 0,
    names: ['Electric Curtain', 'Blackout Curtain', 'Sheer Curtain'],
  },
  ac: {
    label: 'AC',
    unit: '°C',
    min: 18,
    max: 30,
    step: 1,
    adjustable: true,
    wattMin: 380,
    wattMax: 980,
    standby: 5,
    levelOn: [22, 27],
    levelOff: 28,
    names: ['AC Unit', 'Wall AC'],
  },
  humidifier: {
    label: 'Humidifier',
    unit: '%',
    min: 0,
    max: 100,
    step: 5,
    adjustable: true,
    wattMin: 24,
    wattMax: 90,
    standby: 1,
    levelOn: [35, 78],
    levelOff: 0,
    names: ['Humidifier', 'Air Moistener'],
  },
  plug: {
    label: 'Outlet',
    unit: '%',
    min: 0,
    max: 100,
    step: 5,
    adjustable: true,
    wattMin: 20,
    wattMax: 420,
    standby: 1.5,
    levelOn: [25, 95],
    levelOff: 0,
    names: ['Counter Outlet', 'Cooking Outlet', 'Desk Outlet'],
  },
  purifier: {
    label: 'Air Purifier',
    unit: '%',
    min: 0,
    max: 100,
    step: 5,
    adjustable: true,
    wattMin: 18,
    wattMax: 74,
    standby: 1,
    levelOn: [30, 82],
    levelOff: 0,
    names: ['Air Purifier', 'Odor Remover'],
  },
  speaker: {
    label: 'Speaker',
    unit: '%',
    min: 0,
    max: 100,
    step: 5,
    adjustable: true,
    wattMin: 10,
    wattMax: 42,
    standby: 0.6,
    levelOn: [18, 68],
    levelOff: 0,
    names: ['Surround Speaker', 'Desktop Speaker', 'Background Speaker'],
  },
  camera: {
    label: 'Camera',
    unit: '',
    min: 0,
    max: 1,
    step: 1,
    adjustable: false,
    wattMin: 6,
    wattMax: 18,
    standby: 2,
    levelOn: [1, 1],
    levelOff: 0,
    names: ['Security Camera', 'Door Camera'],
  },
  sensor: {
    label: 'Sensor',
    unit: '',
    min: 0,
    max: 1,
    step: 1,
    adjustable: false,
    wattMin: 1,
    wattMax: 4,
    standby: 0.5,
    levelOn: [1, 1],
    levelOff: 0,
    names: ['Door/Window Sensor', 'Smoke Sensor', 'Water Leak Sensor', 'Motion Sensor'],
  },
  lock: {
    label: 'Door Lock',
    unit: '',
    min: 0,
    max: 1,
    step: 1,
    adjustable: false,
    wattMin: 3,
    wattMax: 12,
    standby: 0.8,
    levelOn: [1, 1],
    levelOff: 0,
    names: ['Entry Door Lock'],
  },
}

const alertTemplates = [
  {
    type: 'water',
    severity: 'high',
    titles: ['Kitchen water leak sensor triggered continuously', 'Balcony drain backflow alert'],
    details: ['Recommend checking floor drain and countertop water supply.', 'Recommend switching to rainy day guard template and confirming dehumidification linkage.'],
  },
  {
    type: 'smoke',
    severity: 'high',
    titles: ['Kitchen smoke sensor fluctuation is high', 'Stove area smoke value abnormal'],
    details: ['Please confirm cooking area and exhaust equipment status.', 'Confirm kitchen outlet load before deciding whether to mute.'],
  },
  {
    type: 'offline',
    severity: 'medium',
    titles: ['Device connection interrupted pending confirmation', 'Camera signal temporarily flickering'],
    details: ['Please check network status and device power supply.', 'Network fluctuation recorded, control commands will sync after device recovery.'],
  },
  {
    type: 'energy',
    severity: 'medium',
    titles: ['Outlet load exceeds baseline', 'Living room energy usage short-term spike'],
    details: ['Recommend applying energy saving suggestions or checking high-power devices.', 'Recommend switching some devices to below comfort mode.'],
  },
  {
    type: 'entry',
    severity: 'low',
    titles: ['Hallway home-arrive mode pending confirmation', 'Door lock has entered observation status'],
    details: ['Recommend confirming if away/home scenes have conflicts.', 'After guest permission adjustment, recommend reviewing door lock policy.'],
  },
  {
    type: 'fire',
    severity: 'critical',
    titles: ['Fire Emergency Alert', 'Smoke sensor triggered continuously + temperature abnormal'],
    details: ['Fire emergency evacuation scene activated, please evacuate ASAP.', 'All house lights are flashing, door locks unlocked, please confirm safety.'],
  },
  {
    type: 'intrusion',
    severity: 'critical',
    titles: ['Illegal intrusion alert', 'Abnormal activity detected in away mode'],
    details: ['Security mode activated, cameras are recording.', 'Please confirm if false trigger or need police.'],
  },
  {
    type: 'power',
    severity: 'high',
    titles: ['Power outage recovery notice', 'Main power restored after interruption'],
    details: ['Checked all device online status and restored scenes.', 'Please confirm refrigerator temperature and device running status.'],
  },
  {
    type: 'weather',
    severity: 'high',
    titles: ['Typhoon defense warning', 'Heavy rain flooding protection activated'],
    details: ['Closed all doors and windows, started drainage system.', 'Please check balcony and basement status.'],
  },
  {
    type: 'elderly-care',
    severity: 'medium',
    titles: ['Elderly care reminder', 'No activity in elderly room for long time'],
    details: ['Gentle reminder pushed to children phone.', 'Please confirm elderly status, no urgent action needed.'],
  },
  {
    type: 'pet-activity',
    severity: 'low',
    titles: ['Pet activity reminder', 'Activity detected in pet area'],
    details: ['Pet guard mode activated, AC maintains comfortable temperature.', 'Can check pet status via camera.'],
  },
]

const automationTemplateSeeds = [
  {
    id: 'tpl-arrive',
    name: 'Home Warming Template',
    trigger: 'Person detected arriving home after 18:30',
    actions: ['Hallway light 65%', 'Living room main light 58%', 'Curtains open to 75%'],
    summary: 'Light up entryway and living room first.',
    priority: 6,
    category: 'lifestyle',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-night',
    name: 'Night Patrol Quiet Template',
    trigger: 'Enter quiet hours at 23:10',
    actions: ['Bedroom lights off', 'Hallway night light 15%', 'Camera enters patrol'],
    summary: 'Ensure nighttime quiet but keep necessary lighting.',
    priority: 5,
    category: 'lifestyle',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-energy',
    name: 'Away Energy Saving Template',
    trigger: 'Geofence determines away for 10 minutes',
    actions: ['Non-essential lights off', 'AC switches to standby temperature', 'High-load outlets off'],
    summary: 'Prioritize shutting down high-energy devices.',
    priority: 7,
    category: 'energy',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-fire-emergency',
    name: 'Fire Emergency Evacuation',
    trigger: 'Smoke sensor triggered continuously + temperature > 60°C',
    actions: ['All house lights 100% flash', 'All curtains fully open', 'All door locks unlocked', 'Turn off high-power outlets', 'Push emergency alert'],
    summary: 'Auto evacuate and alert when fire detected.',
    priority: 10,
    category: 'emergency',
    overrideSilentWindow: true,
  },
  {
    id: 'tpl-water-burst',
    name: 'Water Burst Protection',
    trigger: 'Water leak sensor triggered + water pressure sensor abnormal',
    actions: ['Close main water valve', 'Turn off kitchen/bathroom outlets', 'Turn on dehumidifier max power', 'Push alert'],
    summary: 'Auto cut water and alert when pipe burst detected.',
    priority: 9,
    category: 'emergency',
    overrideSilentWindow: true,
  },
  {
    id: 'tpl-intrusion-alert',
    name: 'Illegal Intrusion Alert',
    trigger: 'Away mode + door/window/motion sensor triggered',
    actions: ['All house lights 100%', 'Camera 24/7 recording', 'Speaker plays alarm', 'Push emergency alert'],
    summary: 'Auto alert when intrusion detected in away mode.',
    priority: 9,
    category: 'emergency',
    overrideSilentWindow: true,
  },
  {
    id: 'tpl-typhoon-defense',
    name: 'Typhoon Defense Mode',
    trigger: 'Weather API forecasts typhoon arriving within 24h',
    actions: ['Close all windows/curtains', 'Stow balcony equipment', 'Switch to security mode', 'Push typhoon warning'],
    summary: 'Auto close windows and alert before typhoon arrives.',
    priority: 8,
    category: 'weather',
    overrideSilentWindow: true,
  },
  {
    id: 'tpl-rain-flood',
    name: 'Heavy Rain Flood Protection',
    trigger: 'Weather forecast heavy rain + balcony/basement water leak triggered',
    actions: ['Close first floor doors/windows', 'Start drainage pump', 'Cameras on', 'Push flood alert'],
    summary: 'Auto close doors/windows and drain when heavy rain flooding.',
    priority: 8,
    category: 'weather',
    overrideSilentWindow: true,
  },
  {
    id: 'tpl-snow-antifreeze',
    name: 'Snow Anti-freeze Mode',
    trigger: 'Outdoor temperature < -5°C for 2 hours',
    actions: ['Pipe anti-freeze heating on', 'AC set to 18°C anti-freeze', 'Check door/window seals', 'Push anti-freeze reminder'],
    summary: 'Auto start anti-freeze measures in extreme cold.',
    priority: 7,
    category: 'weather',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-heat-save',
    name: 'High Temp Energy Save Mode',
    trigger: 'Outdoor temperature > 35°C + peak electricity hours',
    actions: ['Turn off non-essential AC', 'AC set to 27°C', 'Close curtains', 'Push energy saving suggestion'],
    summary: 'Auto save energy and adjust AC during high temp periods.',
    priority: 6,
    category: 'energy',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-elderly-care',
    name: 'Elderly Care Mode',
    trigger: 'Elderly room no activity for 2 hours + 7:00-21:00',
    actions: ['Camera check (privacy mode)', 'Push reminder to children', 'Turn on soft lighting', 'Voice assistant inquiry'],
    summary: 'Auto care when elderly has no activity for long time.',
    priority: 8,
    category: 'care',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-baby-care',
    name: 'Baby Care Mode',
    trigger: 'Baby room cry sensor triggered',
    actions: ['Dim lights 20%', 'Play white noise', 'Push notification to parents', 'Adjust temperature to 24°C'],
    summary: 'Auto soothe baby and notify parents when crying.',
    priority: 7,
    category: 'care',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-pet-guard',
    name: 'Pet Guard Mode',
    trigger: 'Away mode + pet area sensor triggered',
    actions: ['Cameras on', 'Check water dispenser', 'Keep AC at 24°C', 'Push phone notification'],
    summary: 'Auto guard pet status when away.',
    priority: 5,
    category: 'care',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-power-recovery',
    name: 'Power Outage Recovery Mode',
    trigger: 'Main power restored after interruption',
    actions: ['Check device online', 'Restore scene status', 'Check refrigerator temperature', 'Push outage report'],
    summary: 'Auto check and restore devices after power recovery.',
    priority: 7,
    category: 'energy',
    overrideSilentWindow: true,
  },
  {
    id: 'tpl-peak-valley',
    name: 'Peak-Valley Price Optimization',
    trigger: 'Electricity price enters valley period (22:00-06:00)',
    actions: ['Start washer/dishwasher', 'EV charging', 'Water heater preheat', 'Push valley price notification'],
    summary: 'Auto start high-energy devices during valley price hours.',
    priority: 4,
    category: 'energy',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-long-away',
    name: 'Long Away Mode',
    trigger: 'Geofence away + calendar shows 7+ days business trip',
    actions: ['Turn off non-essential devices', 'Fridge energy save mode', 'Random lights on/off timer', 'Security max level'],
    summary: 'Auto save energy and maintain security during long absence.',
    priority: 7,
    category: 'lifestyle',
    overrideSilentWindow: true,
  },
  {
    id: 'tpl-party-mode',
    name: 'Party Mode',
    trigger: 'Manual trigger or calendar shows party event',
    actions: ['Living room color lights', 'Speaker volume up', 'AC cool to 22°C', 'Kitchen lights brighter'],
    summary: 'Auto adjust lights and music during party.',
    priority: 3,
    category: 'lifestyle',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-maintenance',
    name: 'Maintenance Mode',
    trigger: 'Manual trigger + technician temporary permission',
    actions: ['Open maintenance area permissions', 'Turn off sensitive cameras', 'Log operations', 'Push maintenance notification'],
    summary: 'Auto open permissions and log during maintenance.',
    priority: 5,
    category: 'lifestyle',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-sleep-optimize',
    name: 'Sleep Quality Optimization',
    trigger: 'Sleep sensor detects sleep + 22:00-07:00',
    actions: ['Lights 15 min gradual off', 'AC sleep curve', 'Humidifier 55%', 'Turn off non-security devices'],
    summary: 'Auto optimize sleep environment after falling asleep.',
    priority: 6,
    category: 'care',
    overrideSilentWindow: false,
  },
  {
    id: 'tpl-delivery',
    name: 'Delivery Arrival Mode',
    trigger: 'Doorbell camera recognizes courier + 8:00-20:00',
    actions: ['Hallway lights brighter', 'Camera recording', 'Door lock temporary unlock', 'Push phone video'],
    summary: 'Auto light up and notify when courier arrives.',
    priority: 4,
    category: 'lifestyle',
    overrideSilentWindow: false,
  },
]

const onboardingSeeds = [
  { id: 'candidate-lock', name: 'Backup Door Lock', type: 'lock', preferredRoom: 'entry', matter: true },
  { id: 'candidate-sensor', name: 'Window/Door Sensor', type: 'sensor', preferredRoom: 'bedroom', matter: true },
  { id: 'candidate-plug', name: 'Coffee Machine Outlet', type: 'plug', preferredRoom: 'kitchen', matter: false },
  { id: 'candidate-light', name: 'Bedside Ambient Light', type: 'light', preferredRoom: 'bedroom', matter: false },
]

const memberSeeds = [
  { id: 'member-owner', name: 'Home Admin', permission: 'admin', scope: 'Full house control' },
  { id: 'member-partner', name: 'Co-resident', permission: 'editor', scope: 'Common areas + Bedroom' },
  { id: 'member-guest', name: 'Guest Account', permission: 'viewer', scope: 'View common areas only' },
]

let cachedHomeData = null

function buildRoomRecords (profile, rng) {
  const count = randomInt(4, 5, rng)
  return roomBlueprints.slice(0, count).map((room, index) => ({
    id: `room-${room.id}`,
    name: room.name,
    alias: room.alias,
    note: room.note,
    rank: index + 1,
    occupancyLabel: pick(['Occupied', 'Away briefly', 'Quiet standby', 'Preparing to rest'], rng),
    climate: {
      temperature: randomInt(20, 28, rng),
      humidity: randomInt(36, 68, rng),
    },
    profileTone: profile.focusLabel,
  }))
}

function buildDevice (room, type, index, rng) {
  const template = deviceTemplates[type]
  const on = rng() < (type === 'sensor' || type === 'camera' || type === 'lock' ? 0.82 : 0.66)
  const isOnline = rng() < 0.84
  const level = on
    ? randomInt(template.levelOn[0], template.levelOn[1], rng)
    : template.levelOff
  return {
    id: `device-${room.id}-${type}-${index + 1}`,
    type,
    typeLabel: template.label,
    name: pick(template.names, rng),
    roomId: room.id,
    roomName: room.name,
    unit: template.unit,
    min: template.min,
    max: template.max,
    step: template.step,
    adjustable: !!template.adjustable,
    on,
    isOnline,
    level,
    wattMin: template.wattMin,
    wattMax: template.wattMax,
    standbyDraw: template.standby,
    privacyLevel: type === 'lock' || type === 'camera' ? 'strict' : 'standard',
    lastSeenLabel: pick(['Just now', '2 min ago', '5 min ago', '12 min ago'], rng),
    statusLine: isOnline ? 'Connected' : 'Connection lost, waiting to recover',
  }
}

function buildDevices (roomList, rng) {
  return roomList.flatMap(room => {
    const blueprint = roomBlueprints.find(item => `room-${item.id}` === room.id)
    return (blueprint?.deviceTypes || []).map((type, index) => buildDevice(room, type, index, rng))
  })
}

function sceneEffectForDevice (device, sceneId, rng) {
  if (sceneId === 'scene-home') {
    if (device.type === 'light') {
      return { deviceId: device.id, on: true, level: randomInt(55, 78, rng) }
    }
    if (device.type === 'curtain') {
      return { deviceId: device.id, on: true, level: randomInt(65, 90, rng) }
    }
    if (device.type === 'speaker') {
      return { deviceId: device.id, on: true, level: randomInt(18, 34, rng) }
    }
    if (device.type === 'ac') {
      return { deviceId: device.id, on: true, level: randomInt(24, 26, rng) }
    }
  }
  if (sceneId === 'scene-movie') {
    if (device.roomName === 'Living Room' && device.type === 'light') {
      return { deviceId: device.id, on: true, level: 18 }
    }
    if (device.roomName === 'Living Room' && device.type === 'curtain') {
      return { deviceId: device.id, on: true, level: 0 }
    }
    if (device.roomName === 'Living Room' && device.type === 'speaker') {
      return { deviceId: device.id, on: true, level: 42 }
    }
  }
  if (sceneId === 'scene-sleep') {
    if (device.type === 'light') {
      return { deviceId: device.id, on: device.roomName === 'Hallway', level: device.roomName === 'Hallway' ? 15 : 0 }
    }
    if (device.type === 'ac' && device.roomName === 'Bedroom') {
      return { deviceId: device.id, on: true, level: 24 }
    }
    if (device.type === 'curtain') {
      return { deviceId: device.id, on: true, level: 0 }
    }
  }
  if (sceneId === 'scene-away') {
    if (device.type === 'lock' || device.type === 'camera' || device.type === 'sensor') {
      return { deviceId: device.id, on: true, level: device.max || 1 }
    }
    if (device.type === 'ac') {
      return { deviceId: device.id, on: false, level: 28 }
    }
    return { deviceId: device.id, on: false, level: 0 }
  }
  if (sceneId === 'scene-fire-emergency') {
    return { deviceId: device.id, on: device.type === 'light', level: device.type === 'light' ? 100 : (device.type === 'curtain' ? 100 : (device.type === 'lock' ? 0 : 0)) }
  }
  if (sceneId === 'scene-water-burst') {
    if (device.type === 'plug' && (device.roomName === 'Kitchen' || device.roomName === 'Bathroom')) {
      return { deviceId: device.id, on: false, level: 0 }
    }
    if (device.type === 'humidifier') {
      return { deviceId: device.id, on: true, level: 100 }
    }
  }
  if (sceneId === 'scene-intrusion-alert') {
    if (device.type === 'light') {
      return { deviceId: device.id, on: true, level: 100 }
    }
    if (device.type === 'camera') {
      return { deviceId: device.id, on: true, level: 1 }
    }
    if (device.type === 'lock') {
      return { deviceId: device.id, on: true, level: 1 }
    }
  }
  if (sceneId === 'scene-typhoon') {
    if (device.type === 'curtain') {
      return { deviceId: device.id, on: true, level: 0 }
    }
    if (device.type === 'sensor') {
      return { deviceId: device.id, on: true, level: 1 }
    }
  }
  if (sceneId === 'scene-party') {
    if (device.roomName === 'Living Room' && device.type === 'light') {
      return { deviceId: device.id, on: true, level: randomInt(70, 100, rng) }
    }
    if (device.roomName === 'Living Room' && device.type === 'speaker') {
      return { deviceId: device.id, on: true, level: randomInt(55, 75, rng) }
    }
    if (device.type === 'ac') {
      return { deviceId: device.id, on: true, level: 22 }
    }
    if (device.roomName === 'Kitchen' && device.type === 'light') {
      return { deviceId: device.id, on: true, level: 90 }
    }
  }
  if (sceneId === 'scene-sleep-optimize') {
    if (device.type === 'light') {
      return { deviceId: device.id, on: false, level: 0 }
    }
    if (device.type === 'ac' && device.roomName === 'Bedroom') {
      return { deviceId: device.id, on: true, level: 24 }
    }
    if (device.type === 'humidifier' && device.roomName === 'Bedroom') {
      return { deviceId: device.id, on: true, level: 55 }
    }
  }
  return { deviceId: device.id, on: device.on, level: device.level }
}

function buildScenes (deviceList, rng) {
  const sceneSeeds = [
    {
      id: 'scene-home',
      name: 'Home Warming',
      mood: 'Light up entryway and living room first.',
      energyMode: 'Balanced',
      geofenceMode: 'home',
    },
    {
      id: 'scene-movie',
      name: 'Cinema Immersion',
      mood: 'Living room low light + curtains closed + speaker softly on.',
      energyMode: 'Comfort',
      geofenceMode: 'off',
    },
    {
      id: 'scene-sleep',
      name: 'Night Patrol Quiet',
      mood: 'Only necessary night light and bedroom temperature.',
      energyMode: 'Energy Saving',
      geofenceMode: 'off',
    },
    {
      id: 'scene-away',
      name: 'Away Guard',
      mood: 'Turn off high-energy devices, keep security chain.',
      energyMode: 'Energy Saving',
      geofenceMode: 'away',
    },
    {
      id: 'scene-fire-emergency',
      name: 'Fire Emergency Evacuation',
      mood: 'All house lights 100% flash, curtains fully open, door locks unlocked.',
      energyMode: 'Emergency',
      geofenceMode: 'off',
    },
    {
      id: 'scene-water-burst',
      name: 'Water Burst Protection',
      mood: 'Turn off kitchen/bathroom outlets, dehumidifier max power.',
      energyMode: 'Energy Saving',
      geofenceMode: 'off',
    },
    {
      id: 'scene-intrusion-alert',
      name: 'Illegal Intrusion Alert',
      mood: 'All house lights 100%, camera recording, speaker alarm.',
      energyMode: 'Emergency',
      geofenceMode: 'away',
    },
    {
      id: 'scene-typhoon',
      name: 'Typhoon Defense',
      mood: 'Close all curtains, check door/window sensors.',
      energyMode: 'Balanced',
      geofenceMode: 'off',
    },
    {
      id: 'scene-party',
      name: 'Party Mode',
      mood: 'Living room color lights + speaker volume up + AC 22°C.',
      energyMode: 'Comfort',
      geofenceMode: 'off',
    },
    {
      id: 'scene-sleep-optimize',
      name: 'Sleep Optimization',
      mood: 'Lights gradual off + AC sleep curve + humidifier 55%.',
      energyMode: 'Energy Saving',
      geofenceMode: 'off',
    },
  ]
  return sceneSeeds.map(seed => ({
    ...seed,
    highlight: pick(['Recommended', 'Frequently Used', 'Evening', 'Energy Saving', 'Emergency', 'Security'], rng),
    effects: deviceList.map(device => sceneEffectForDevice(device, seed.id, rng)).filter(Boolean),
  }))
}

function buildAutomations (deviceList, rng) {
  const statusOptions = ['stable', 'attention', 'draft']
  const lastRunOptions = [
    'Today 19:22', 'Today 08:40', 'Yesterday 23:05', 'Today 14:15',
    'Today 06:30', 'Yesterday 20:10', 'Today 11:45', 'Today 16:20',
    'Today 03:15', 'Today 22:50', 'Yesterday 18:30', 'Today 09:00',
  ]

  return [
    // === Original automations ===
    {
      id: 'auto-entry-light',
      name: 'Entryway Home Arrival Light',
      trigger: 'Door lock opened + person detected in entryway',
      actions: ['Entryway light 65%', 'Living room main light 50%'],
      enabled: true,
      priority: randomInt(6, 9, rng),
      source: 'built-in',
      status: 'stable',
      lastRunLabel: 'Today 19:22',
      category: 'lifestyle',
      overrideSilentWindow: false,
    },
    {
      id: 'auto-water-watch',
      name: 'Wet Area Anomaly Guard',
      trigger: 'Water leak or smoke sensor triggered',
      actions: ['Outlet power off', 'Push alert card', 'Switch to rainy day guard'],
      enabled: rng() < 0.72,
      priority: randomInt(4, 8, rng),
      source: 'built-in',
      status: 'attention',
      lastRunLabel: 'Today 08:40',
      category: 'emergency',
      overrideSilentWindow: true,
    },
    {
      id: 'auto-silent-window',
      name: 'Silent Window Voyage',
      trigger: 'Enter quiet hours after 23:00',
      actions: ['Entryway night light stays at 15%', 'Turn off background speaker', 'Bedroom temp to 24°'],
      enabled: true,
      priority: randomInt(3, 7, rng),
      source: 'built-in',
      status: 'stable',
      lastRunLabel: 'Yesterday 23:05',
      category: 'lifestyle',
      overrideSilentWindow: false,
    },
    // === Extreme safety ===
    {
      id: 'auto-fire-emergency',
      name: 'Fire Emergency Evacuation',
      trigger: 'Smoke sensor continuous trigger + temperature > 60°C',
      actions: ['All house lights 100% flash', 'All curtains fully open', 'All door locks unlocked', 'Turn off high-power outlets', 'Push emergency alert'],
      enabled: true,
      priority: 10,
      source: 'built-in',
      status: 'stable',
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'emergency',
      overrideSilentWindow: true,
    },
    {
      id: 'auto-water-burst',
      name: 'Water Burst Protection',
      trigger: 'Water leak sensor triggered + water pressure sensor abnormal',
      actions: ['Close main water valve', 'Turn off kitchen/bathroom outlets', 'Turn on dehumidifier max power', 'Push alert'],
      enabled: rng() < 0.65,
      priority: 9,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'emergency',
      overrideSilentWindow: true,
    },
    {
      id: 'auto-intrusion-alert',
      name: 'Illegal Intrusion Alert',
      trigger: 'Away mode + door/window/motion sensor triggered',
      actions: ['All house lights 100%', 'Camera 24/7 recording', 'Speaker plays alarm', 'Push emergency alert'],
      enabled: true,
      priority: 9,
      source: 'built-in',
      status: 'stable',
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'emergency',
      overrideSilentWindow: true,
    },
    // === Extreme weather ===
    {
      id: 'auto-typhoon-defense',
      name: 'Typhoon Defense Mode',
      trigger: 'Weather API forecasts typhoon arriving within 24h',
      actions: ['Close all windows/curtains', 'Stow balcony equipment', 'Switch to security mode', 'Push typhoon warning'],
      enabled: rng() < 0.55,
      priority: 8,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'weather',
      overrideSilentWindow: true,
    },
    {
      id: 'auto-rain-flood',
      name: 'Heavy Rain Flood Protection',
      trigger: 'Weather forecast heavy rain + balcony/basement water leak triggered',
      actions: ['Close first floor doors/windows', 'Start drainage pump', 'Cameras on', 'Push flood alert'],
      enabled: rng() < 0.6,
      priority: 8,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'weather',
      overrideSilentWindow: true,
    },
    {
      id: 'auto-snow-antifreeze',
      name: 'Snow Anti-freeze Mode',
      trigger: 'Outdoor temperature < -5°C for 2 hours',
      actions: ['Pipe anti-freeze heating on', 'AC set to 18°C anti-freeze', 'Check door/window seals', 'Push anti-freeze reminder'],
      enabled: rng() < 0.45,
      priority: 7,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'weather',
      overrideSilentWindow: false,
    },
    {
      id: 'auto-heat-save',
      name: 'High Temp Energy Save Mode',
      trigger: 'Outdoor temperature > 35°C + peak electricity hours',
      actions: ['Turn off non-essential AC', 'AC set to 27°C', 'Close curtains', 'Push energy saving suggestion'],
      enabled: rng() < 0.5,
      priority: 6,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'energy',
      overrideSilentWindow: false,
    },
    // === Special care ===
    {
      id: 'auto-elderly-care',
      name: 'Elderly Care Mode',
      trigger: 'Elderly room no activity for 2 hours + 7:00-21:00',
      actions: ['Camera check (privacy mode)', 'Push reminder to children', 'Turn on soft lighting', 'Voice assistant inquiry'],
      enabled: rng() < 0.4,
      priority: 8,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'care',
      overrideSilentWindow: false,
    },
    {
      id: 'auto-baby-care',
      name: 'Baby Care Mode',
      trigger: 'Baby room cry sensor triggered',
      actions: ['Dim lights 20%', 'Play white noise', 'Push notification to parents', 'Adjust temperature to 24°C'],
      enabled: rng() < 0.35,
      priority: 7,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'care',
      overrideSilentWindow: false,
    },
    {
      id: 'auto-pet-guard',
      name: 'Pet Guard Mode',
      trigger: 'Away mode + pet area sensor triggered',
      actions: ['Cameras on', 'Check water dispenser', 'Keep AC at 24°C', 'Push phone notification'],
      enabled: rng() < 0.45,
      priority: 5,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'care',
      overrideSilentWindow: false,
    },
    // === Energy management ===
    {
      id: 'auto-power-recovery',
      name: 'Power Outage Recovery Mode',
      trigger: 'Main power restored after interruption',
      actions: ['Check device online', 'Restore scene status', 'Check refrigerator temperature', 'Push outage report'],
      enabled: true,
      priority: 7,
      source: 'built-in',
      status: 'stable',
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'energy',
      overrideSilentWindow: true,
    },
    {
      id: 'auto-peak-valley',
      name: 'Peak-Valley Price Optimization',
      trigger: 'Electricity price enters valley period (22:00-06:00)',
      actions: ['Start washer/dishwasher', 'EV charging', 'Water heater preheat', 'Push valley price notification'],
      enabled: rng() < 0.55,
      priority: 4,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'energy',
      overrideSilentWindow: false,
    },
    // === Lifestyle anomalies ===
    {
      id: 'auto-long-away',
      name: 'Long Away Mode',
      trigger: 'Geofence away + calendar shows 7+ days business trip',
      actions: ['Turn off non-essential devices', 'Fridge energy save mode', 'Random lights on/off timer', 'Security max level'],
      enabled: rng() < 0.5,
      priority: 7,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'lifestyle',
      overrideSilentWindow: true,
    },
    {
      id: 'auto-party-mode',
      name: 'Party Mode',
      trigger: 'Manual trigger or calendar shows party event',
      actions: ['Living room color lights', 'Speaker volume up', 'AC cool to 22°C', 'Kitchen lights brighter'],
      enabled: rng() < 0.3,
      priority: 3,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'lifestyle',
      overrideSilentWindow: false,
    },
    {
      id: 'auto-maintenance',
      name: 'Maintenance Mode',
      trigger: 'Manual trigger + technician temporary permission',
      actions: ['Open maintenance area permissions', 'Turn off sensitive cameras', 'Log operations', 'Push maintenance notification'],
      enabled: rng() < 0.35,
      priority: 5,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'lifestyle',
      overrideSilentWindow: false,
    },
    {
      id: 'auto-sleep-optimize',
      name: 'Sleep Quality Optimization',
      trigger: 'Sleep sensor detects sleep + 22:00-07:00',
      actions: ['Lights 15 min gradual off', 'AC sleep curve', 'Humidifier 55%', 'Turn off non-security devices'],
      enabled: rng() < 0.6,
      priority: 6,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'care',
      overrideSilentWindow: false,
    },
    {
      id: 'auto-delivery',
      name: 'Delivery Arrival Mode',
      trigger: 'Doorbell camera recognizes courier + 8:00-20:00',
      actions: ['Hallway lights brighter', 'Camera recording', 'Door lock temporary unlock', 'Push phone video'],
      enabled: rng() < 0.5,
      priority: 4,
      source: 'built-in',
      status: pick(statusOptions, rng),
      lastRunLabel: pick(lastRunOptions, rng),
      category: 'lifestyle',
      overrideSilentWindow: false,
    },
  ]
}

function buildAlerts (roomList, deviceList, rng) {
  const count = randomInt(4, 6, rng)
  return Array.from({ length: count }, (_, index) => {
    const room = roomList[index % roomList.length]
    const template = alertTemplates[index % alertTemplates.length]
    let device
    switch (template.type) {
      case 'offline': {
        device = deviceList.find(item => !item.isOnline) || deviceList[index]

        break
      }
      case 'entry': {
        device = deviceList.find(item => item.roomId === room.id && (item.type === 'lock' || item.type === 'sensor')) || deviceList[index]

        break
      }
      case 'water':
      case 'smoke': {
        device = deviceList.find(item => item.roomId === room.id && (item.type === 'sensor' || item.type === 'plug')) || deviceList[index]

        break
      }
      case 'fire': {
        device = deviceList.find(item => item.type === 'sensor' && item.roomName === 'Kitchen') || deviceList[index]

        break
      }
      case 'intrusion': {
        device = deviceList.find(item => item.type === 'camera' || item.type === 'sensor') || deviceList[index]

        break
      }
      case 'power': {
        device = deviceList.find(item => item.type === 'plug') || deviceList[index]

        break
      }
      case 'weather': {
        device = deviceList.find(item => item.type === 'sensor' || item.type === 'curtain') || deviceList[index]

        break
      }
      case 'elderly-care': {
        device = deviceList.find(item => item.type === 'sensor' && item.roomName === 'Bedroom') || deviceList[index]

        break
      }
      case 'pet-activity': {
        device = deviceList.find(item => item.type === 'camera') || deviceList[index]

        break
      }
      default: {
        device = deviceList.find(item => item.roomId === room.id) || deviceList[index]
      }
    }
    return {
      id: `alert-${template.type}-${index + 1}`,
      type: template.type,
      severity: template.severity,
      title: pick(template.titles, rng),
      detail: pick(template.details, rng),
      roomId: room.id,
      roomName: room.name,
      deviceId: device?.id || '',
      deviceName: device?.name || 'Unassigned Device',
      status: index < 2 ? 'open' : (rng() < 0.45 ? 'open' : 'resolved'),
      createdAt: pick(['Today 07:48', 'Today 09:12', 'Today 18:05', 'Yesterday 23:20', 'Today 14:30', 'Today 11:15'], rng),
      suggestion: pick(['Check related room', 'Apply energy saving suggestion', 'Switch to night patrol quiet', 'Confirm permission policy', 'Check sensor status', 'Contact property management'], rng),
    }
  })
}

function buildEnergyTrend (rng) {
  const base = randomInt(34, 48, rng)
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'].map((label, index) => ({
    label,
    total: base + index * randomInt(0, 4, rng) + randomInt(-5, 8, rng),
    baseline: base + index * 2,
  }))
}

function buildOnboardingCandidates (roomList, rng) {
  return onboardingSeeds.map((item, index) => ({
    id: `${item.id}-${index + 1}`,
    name: item.name,
    type: item.type,
    preferredRoomId: roomList.find(room => room.id === `room-${item.preferredRoom}`)?.id || roomList[0]?.id || '',
    matter: typeof item.matter === 'boolean' ? item.matter : rng() < 0.5,
    expectedLevel: randomInt(40, 85, rng),
    statusLine: pick(['Waiting for QR scan', 'Auto discoverable', 'Requires manual confirmation'], rng),
  }))
}

function buildSessionHomeData () {
  const seed = Date.now() ^ randomInt(0, 999_999_999, sessionRng)
  const rng = mulberry32(seed)
  const profile = pick(householdProfiles, rng)
  const roomList = buildRoomRecords(profile, rng)
  const deviceList = buildDevices(roomList, rng)
  const sceneList = buildScenes(deviceList, rng)
  cachedHomeData = {
    sessionMeta: {
      sessionTag: `${pick(['Morning Light', 'Dusk Light', 'Night Patrol', 'Rainy Period'], rng)}-${randomInt(12, 98, rng)}`,
      householdLabel: profile.householdLabel,
      focusLabel: profile.focusLabel,
      ambientLine: profile.ambientLine,
      guideLine: profile.guideLine,
      currentMode: profile.currentMode,
      weatherLine: profile.weatherLine,
      accent: profile.accent,
      quietWindow: pick(['22:30-06:30', '23:00-07:00', '00:00-08:00'], rng),
      openedAt: new Date().toLocaleString('en-US', { hour12: false }),
      focusRoomId: pick(roomList, rng)?.id || roomList[0]?.id || '',
      featuredSceneId: pick(sceneList, rng)?.id || sceneList[0]?.id || '',
    },
    rooms: roomList,
    devices: deviceList,
    scenes: sceneList,
    automations: buildAutomations(deviceList, rng),
    templates: automationTemplateSeeds.map((item, index) => ({
      ...item,
      id: `${item.id}-${index + 1}`,
      enabled: rng() < 0.85,
    })),
    schedules: [
      {
        id: 'schedule-night-window',
        trigger: '23:00',
        action: 'Silent Window Voyage',
        enabled: true,
      },
    ],
    alerts: buildAlerts(roomList, deviceList, rng),
    members: clone(memberSeeds),
    energyTrend: buildEnergyTrend(rng),
    onboardingCandidates: buildOnboardingCandidates(roomList, rng),
  }
}

export async function fetchHomeData () {
  await wait()
  if (!cachedHomeData) {
    buildSessionHomeData()
  }
  return clone(cachedHomeData)
}

export function fetchSmartHomeSessionSnapshot () {
  return clone(cachedHomeData)
}

export function resetSmartHomeMockSession () {
  buildSessionHomeData()
  return clone(cachedHomeData)
}

export function restoreSmartHomeMockSession (snapshot = {}) {
  cachedHomeData = clone(snapshot) || null
  return clone(cachedHomeData)
}

export async function saveAutomation (payload) {
  await wait(200, 340)
  return {
    id: makeId('automation'),
    ...clone(payload),
  }
}

export async function saveSchedule (payload) {
  await wait(160, 300)
  return {
    id: makeId('schedule'),
    ...clone(payload),
  }
}

export async function discoverOnboardingDevices (method = 'scan') {
  await wait(180, 280)
  if (!cachedHomeData) {
    buildSessionHomeData()
  }
  return {
    method,
    devices: clone(cachedHomeData?.onboardingCandidates || []),
  }
}

export async function completeOnboardingDevice (payload = {}) {
  await wait(180, 260)
  if (!cachedHomeData) {
    buildSessionHomeData()
  }
  const source = (cachedHomeData.onboardingCandidates || []).find(item => item.id === payload.deviceId) || cachedHomeData.onboardingCandidates?.[0]
  if (!source) {
    return null
  }
  const template = deviceTemplates[source.type] || deviceTemplates.light
  return {
    id: makeId('device'),
    type: source.type,
    typeLabel: template.label,
    name: source.name,
    roomId: payload.roomId || source.preferredRoomId,
    roomName: '',
    unit: template.unit,
    min: template.min,
    max: template.max,
    step: template.step,
    adjustable: !!template.adjustable,
    on: true,
    isOnline: true,
    level: template.adjustable ? source.expectedLevel : 1,
    wattMin: template.wattMin,
    wattMax: template.wattMax,
    standbyDraw: template.standby,
    privacyLevel: source.type === 'lock' ? 'strict' : 'standard',
    lastSeenLabel: 'Just now',
    statusLine: source.matter ? 'New Matter device joined' : 'Connection completed',
    matter: !!source.matter,
  }
}

export const smartHomeMeta = {
  householdProfiles,
  roomBlueprints,
  deviceTemplates,
  automationTemplateSeeds,
}
