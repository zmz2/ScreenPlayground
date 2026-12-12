// Symptom intelligent analysis service - Simulating 0.5B Qwen LLM medical reasoning
// Uses structured medical knowledge base and reasoning engine for symptom analysis

// Human anatomy system knowledge base
const ANATOMY_MAP = {
  // Head/Nervous system
  head: {
    keywords: ['头', '脑', '颅'],
    context: ['头痛', '头晕', '昏迷', '晕厥', '意识模糊', '偏头痛', '头胀', '头昏'],
    specialty: 'Internal Medicine',
  },
  // Eye
  eye: {
    keywords: ['眼', '目', '视', '瞳孔', '视力', '角膜', '结膜'],
    context: ['眼痛', '眼红', '眼痒', '眼睛', '视力模糊', '视力下降', '视疲劳', '畏光', '流泪', '眼干', '眼屎', '飞蚊症'],
    specialty: 'Ophthalmology',
  },
  // Skin
  skin: {
    keywords: ['皮肤', '皮', '肤', '表皮', '真皮'],
    context: ['皮疹', '瘙痒', '皮肤', '红肿', '痘痘', '痤疮', '湿疹', '荨麻疹', '皮炎', '癣', '色斑', '脱发', '斑', '疱疹', '水泡'],
    specialty: 'Dermatology',
  },
  // Mouth/Teeth
  mouth: {
    keywords: ['牙', '齿', '口腔', '牙龈', '舌头', '嘴唇', '口腔黏膜'],
    context: ['牙痛', '牙齿', '牙龈出血', '口腔溃疡', '口臭', '牙齿松动', '智齿', '牙龈肿痛', '牙周', '舌头痛', '嘴唇裂'],
    specialty: 'Dental',
  },
  // ENT
  ent: {
    keywords: ['鼻', '耳', '喉', '咽', '扁桃', '声带'],
    context: ['鼻塞', '流鼻涕', '打喷嚏', '咽痛', '声音嘶哑', '耳鸣', '听力下降', '中耳炎', '鼻炎', '扁桃体', '喉咙痛', '咽喉'],
    specialty: 'ENT',
  },
  // Respiratory system
  respiratory: {
    keywords: ['肺', '气管', '支气管', '呼吸道', '咳嗽', '痰'],
    context: ['咳嗽', '胸闷', '气喘', '呼吸困难', '呼吸急促', '咳痰', '咳血', '哮喘', '肺炎'],
    specialty: 'Internal Medicine',
  },
  // Digestive system
  digestive: {
    keywords: ['胃', '肠', '肚', '腹', '消化', '食道', '肝', '胆', '胰'],
    context: ['恶心', '呕吐', '腹泻', '腹痛', '胃痛', '肚子疼', '肚子痛', '腹胀', '消化不良', '反酸', '便秘', '黑便', '便血', '拉肚子'],
    specialty: 'Internal Medicine',
  },
  // Cardiovascular
  cardiovascular: {
    keywords: ['心', '心脏', '血管', '血压', '脉搏'],
    context: ['心悸', '心慌', '胸闷', '胸痛', '心律不齐', '心跳快', '心跳慢', '血压高', '血压低'],
    specialty: 'Internal Medicine',
  },
  // Musculoskeletal
  musculoskeletal: {
    keywords: ['关节', '骨', '肌肉', '腱', '韧带', '腰', '颈', '肩', '膝', '踝', '肘', '腕', '脊柱', '脊椎'],
    context: ['关节痛', '腰痛', '腰疼', '颈椎痛', '脖子痛', '肩痛', '肩膀痛', '膝盖痛', '踝关节', '骨折', '骨质疏松', '肌肉酸痛', '扭伤', '拉伤', '僵硬'],
    specialty: 'Orthopedics',
  },
  // Urinary/Reproductive
  urinary: {
    keywords: ['尿', '肾', '膀胱', '尿道', '前列腺'],
    context: ['尿频', '尿急', '尿痛', '血尿', '肾结石', '尿路感染', '前列腺', '小便'],
    specialty: 'Urology',
  },
  // Gynecology
  gynecology: {
    keywords: ['月经', '阴道', '子宫', '卵巢', '乳房', '白带', '妊娠'],
    context: ['痛经', '月经不调', '白带异常', '阴道', '乳房胀痛', '更年期', '不孕', '盆腔炎', '怀孕'],
    specialty: 'Gynecology',
  },
  // Pediatrics
  pediatrics: {
    keywords: ['小儿', '儿童', '宝宝', '婴儿', '幼儿', '小孩'],
    context: ['小儿发热', '小儿咳嗽', '小儿腹泻', '小儿呕吐', '小儿皮疹', '夜啼', '挑食', '发育迟缓', '惊厥', '小儿'],
    specialty: 'Pediatrics',
  },
}

// Symptom severity assessment
const SEVERITY_PATTERNS = {
  emergency: {
    patterns: [
      /剧烈/, /严重/, /大出血/, /昏迷/, /意识模糊/, /昏迷/,
      /胸痛/, /呼吸困难/, /高热不退/, /剧烈头痛/, /休克/,
      /持续.*呕吐/, /无法.*呼吸/, /突然.*失明/, /突然.*瘫痪/,
    ],
    level: 'Critical',
    score: 5,
  },
  urgent: {
    patterns: [
      /持续.*发热/, /频繁.*呕吐/, /严重.*腹痛/,
      /关节.*剧痛/, /视力.*下降/, /持续.*疼痛/,
      /高热/, /反复/, /加重/,
    ],
    level: 'Serious',
    score: 3,
  },
}

// Multi-symptom reasoning rules (symptom combination analysis)
const COMBINATION_RULES = [
  {
    // Headache + vision issues → Ophthalmology
    condition: symptoms => hasSymptom(symptoms, ['头痛', '头胀', '头晕']) && hasSymptom(symptoms, ['视力模糊', '视力下降', '眼']),
    specialty: 'Ophthalmology',
    reason: 'Headache with vision issues, prioritize ophthalmology',
  },
  {
    // Skin itch + rash → Dermatology
    condition: symptoms => hasSymptom(symptoms, ['瘙痒', '痒']) && hasSymptom(symptoms, ['皮疹', '红斑', '痘痘', '湿疹']),
    specialty: 'Dermatology',
    reason: 'Skin itch with rash, typical dermatology symptom',
  },
  {
    // Cough + fever → Internal Medicine (Respiratory)
    condition: symptoms => hasSymptom(symptoms, ['咳嗽', '咳痰']) && hasSymptom(symptoms, ['发热', '发烧', '高热']),
    specialty: 'Internal Medicine',
    reason: 'Cough with fever, check respiratory infection',
  },
  {
    // Abdominal pain + nausea → Internal Medicine (Digestive)
    condition: symptoms => hasSymptom(symptoms, ['腹痛', '胃痛', '肚子']) && hasSymptom(symptoms, ['恶心', '呕吐']),
    specialty: 'Internal Medicine',
    reason: 'Abdominal pain with nausea, check digestive system',
  },
  {
    // Joint pain + stiffness → Orthopedics
    condition: symptoms => hasSymptom(symptoms, ['关节痛', '腰痛', '颈椎', '肩痛', '膝盖']) && hasSymptom(symptoms, ['僵硬', '活动受限', '肿胀']),
    specialty: 'Orthopedics',
    reason: 'Joint pain with limited movement, orthopedics check recommended',
  },
]

// Helper function: check if symptom list contains certain keywords
function hasSymptom (symptoms, keywords) {
  return keywords.some(kw => symptoms.some(s => s.includes(kw)))
}

// Extract medical entities from symptom text (noun phrase recognition)
function extractMedicalEntities (text) {
  const entities = []

  // Iterate through all anatomy mappings
  for (const [system, info] of Object.entries(ANATOMY_MAP)) {
    // Check keywords
    for (const kw of info.keywords) {
      if (text.includes(kw)) {
        entities.push({
          type: 'organ',
          keyword: kw,
          system,
          specialty: info.specialty,
        })
      }
    }
    // Check context symptom words
    for (const ctx of info.context) {
      if (text.includes(ctx)) {
        entities.push({
          type: 'symptom',
          keyword: ctx,
          system,
          specialty: info.specialty,
        })
      }
    }
  }

  return entities
}

// Reasoning engine: comprehensive judgment based on medical knowledge
function medicalReasoning (symptomText) {
  const text = symptomText.toLowerCase().trim()

  // Step 1: Extract medical entities
  const entities = extractMedicalEntities(text)

  if (entities.length === 0) {
    // No specific medical entity recognized, return default recommendation
    return {
      recommendedSpecialties: ['Internal Medicine'],
      matchedKeywords: [],
      severity: 'Mild',
      confidence: 0.5,
      reasoning: 'No specific symptoms recognized, recommend Internal Medicine for initial consultation',
    }
  }

  // Step 2: Count specialty match scores
  const specialtyScores = {}
  const matchedKeywords = []

  for (const entity of entities) {
    if (!matchedKeywords.includes(entity.keyword)) {
      matchedKeywords.push(entity.keyword)
    }

    const specialty = entity.specialty
    if (!specialtyScores[specialty]) {
      specialtyScores[specialty] = {
        score: 0,
        entities: [],
        type: entity.type,
      }
    }
    specialtyScores[specialty].score += entity.type === 'symptom' ? 2 : 1 // Symptom words have higher weight
    specialtyScores[specialty].entities.push(entity.keyword)
  }

  // Step 3: Apply combination rules (multi-symptom correlation analysis)
  const extractedSymptoms = matchedKeywords
  for (const rule of COMBINATION_RULES) {
    if (rule.condition(extractedSymptoms)) {
      const targetSpecialty = rule.specialty
      if (!specialtyScores[targetSpecialty]) {
        specialtyScores[targetSpecialty] = { score: 0, entities: [] }
      }
      specialtyScores[targetSpecialty].score += 5 // Combination rules get high weight
      specialtyScores[targetSpecialty].reasoning = rule.reason
    }
  }

  // Step 4: Sort and select best specialty
  const sorted = Object.entries(specialtyScores)
    .sort((a, b) => b[1].score - a[1].score)

  const topSpecialties = sorted.slice(0, 2).map(([name]) => name)

  // Step 5: Assess severity
  let severity = 'Mild'
  let severityScore = 1

  for (const level of [SEVERITY_PATTERNS.emergency, SEVERITY_PATTERNS.urgent]) {
    for (const pattern of level.patterns) {
      if (pattern.test(text)) {
        severity = level.level
        severityScore = level.score
        break
      }
    }
    if (severity !== 'Mild') {
      break
    }
  }

  // Step 6: Calculate confidence
  const confidence = matchedKeywords.length > 0
    ? Math.min(0.95, 0.7 + matchedKeywords.length * 0.08)
    : 0.5

  return {
    recommendedSpecialties: topSpecialties.length > 0 ? topSpecialties : ['Internal Medicine'],
    matchedKeywords,
    severity,
    confidence: Number.parseFloat(confidence.toFixed(2)),
    reasoning: sorted[0]?.[1]?.reasoning || null,
  }
}

// Public analysis function (simulating LLM call)
function analyzeSymptom (symptomText) {
  if (!symptomText || symptomText.trim().length === 0) {
    return {
      recommendedSpecialties: ['Internal Medicine'],
      matchedKeywords: [],
      severity: 'Mild',
      confidence: 0.5,
      reasoning: 'Please enter a symptom description',
    }
  }

  // Call medical reasoning engine
  return medicalReasoning(symptomText)
}

// Recommend doctors function
function recommendDoctors (symptomText, doctors) {
  const analysis = analyzeSymptom(symptomText)
  const { recommendedSpecialties } = analysis

  // Filter doctors by recommended specialties
  const recommendedDoctors = doctors.filter(doc => recommendedSpecialties.includes(doc.specialty))

  // Sort by rating
  recommendedDoctors.sort((a, b) => b.rating - a.rating)

  return {
    doctors: recommendedDoctors.slice(0, 5),
    analysis,
  }
}

export {
  analyzeSymptom,
  recommendDoctors,
}
