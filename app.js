const metrics = [
  {
    key: "shortPpm",
    evidenceKey: "electrical",
    label: "Short fail rate",
    unit: "ppm",
    placeholder: "例：250",
    hint: "金屬或線路短路失效率。Bridging 通常會被此指標推高。",
    thresholds: [10, 50, 200, 1000, 3000],
    min: 0,
    max: 5000,
    step: 10
  },
  {
    key: "openPpm",
    evidenceKey: "electrical",
    label: "Open fail rate",
    unit: "ppm",
    placeholder: "例：180",
    hint: "線路、contact、via open 失效率。Open / via not open 會被此指標推高。",
    thresholds: [10, 50, 200, 1000, 3000],
    min: 0,
    max: 5000,
    step: 10
  },
  {
    key: "leakageRatio",
    evidenceKey: "electrical",
    label: "Leakage vs baseline",
    unit: "x",
    placeholder: "例：2.4",
    hint: "漏電相對 baseline 的倍數。Plasma damage、corrosion 會較敏感。",
    thresholds: [1.2, 1.5, 2, 5, 10],
    min: 1,
    max: 12,
    step: 0.1
  },
  {
    key: "cd3Sigma",
    evidenceKey: "cd",
    label: "CD 3 sigma",
    unit: "nm",
    placeholder: "例：3.5",
    hint: "關鍵尺寸 3 sigma 或同等 CDU 指標。",
    thresholds: [1, 2, 3, 5, 8],
    min: 0,
    max: 10,
    step: 0.1
  },
  {
    key: "overlayError",
    evidenceKey: "overlay",
    label: "Overlay total error",
    unit: "nm",
    placeholder: "例：4.2",
    hint: "可用 sqrt(X^2 + Y^2)，或直接輸入最大 overlay error。",
    thresholds: [1, 2, 3, 5, 8],
    min: 0,
    max: 10,
    step: 0.1
  },
  {
    key: "thicknessNu",
    evidenceKey: "thickness",
    label: "Film thickness NU",
    unit: "%",
    placeholder: "例：4.8",
    hint: "薄膜厚度 non-uniformity、range/mean 或等效指標。",
    thresholds: [1, 2, 3, 5, 8],
    min: 0,
    max: 10,
    step: 0.1
  },
  {
    key: "etchError",
    evidenceKey: "etch",
    label: "Etch depth error",
    unit: "%",
    placeholder: "例：7",
    hint: "蝕刻深度相對 target 的偏差，正負值皆可輸入，系統取絕對值。",
    thresholds: [1, 2, 5, 8, 12],
    absolute: true,
    min: -15,
    max: 15,
    step: 0.5
  },
  {
    key: "plasmaDelta",
    evidenceKey: "plasma",
    label: "RF power / bias deviation",
    unit: "%",
    placeholder: "例：9",
    hint: "RF power、bias、plasma time 相對 recipe baseline 的偏差。",
    thresholds: [2, 5, 8, 12, 20],
    absolute: true,
    min: -25,
    max: 25,
    step: 0.5
  },
  {
    key: "residueNm",
    evidenceKey: "residue",
    label: "Residue / scum thickness",
    unit: "nm",
    placeholder: "例：2.5",
    hint: "顯影後殘留、polymer residue 或底部殘膜厚度。",
    thresholds: [0.5, 1, 2, 5, 10],
    min: 0,
    max: 15,
    step: 0.1
  },
  {
    key: "particleCount",
    evidenceKey: "particle",
    label: "Added particle count",
    unit: "counts/cm²",
    placeholder: "例：0.35",
    hint: "相對 baseline 新增粒子數或 killer defect density。",
    thresholds: [0.02, 0.05, 0.1, 0.3, 0.8],
    min: 0,
    max: 1,
    step: 0.01
  },
  {
    key: "queueTime",
    evidenceKey: "environment",
    label: "Queue time after wet step",
    unit: "hr",
    placeholder: "例：10",
    hint: "wet clean、strip、metal exposure 後等待時間。腐蝕與吸濕風險會上升。",
    thresholds: [1, 2, 4, 8, 16],
    min: 0,
    max: 24,
    step: 0.5
  },
  {
    key: "humidity",
    evidenceKey: "environment",
    label: "Relative humidity",
    unit: "%",
    placeholder: "例：48",
    hint: "濕度越高，金屬腐蝕、水氣吸附、剝離風險越高。",
    thresholds: [35, 40, 45, 55, 65],
    min: 20,
    max: 80,
    step: 1
  }
];

const morphologyBoosts = {
  none: {},
  bridge: { pattern: 5, electrical: 2, residue: 1 },
  open: { pattern: 4, electrical: 3, etch: 1 },
  residue: { pattern: 3, residue: 5, cd: 1 },
  shift: { pattern: 2, overlay: 5 },
  corrosion: { pattern: 4, environment: 4, residue: 1 },
  peel: { pattern: 5, thickness: 2, particle: 2 },
  scratch: { pattern: 5, particle: 3 },
  randomParticle: { particle: 5, pattern: 2 }
};

const defects = [
  {
    name: "圖形橋接",
    en: "Bridging",
    family: "Lithography / Etch",
    stage: "Photo, develop, etch",
    cause: "曝光能量過高、focus drift、顯影不足、resist profile collapse、蝕刻不足或殘留造成相鄰線路連接。",
    evidence: "short fail、線路相連、CD 偏大、顯影或蝕刻殘留、曝光能量或 focus 異常。",
    solution: "校正 scanner/stepper dose 與 focus；檢查顯影液濃度、溫度與時間；增加 descum 或 post-etch clean；檢查 mask bias/OPC 與 etch endpoint。",
    question: ["SEM/optical 是否可看到兩條 line 實體相連？", "請補 line/space CD mean 與 3 sigma。", "post-clean 或 descum 後 short fail 是否下降？"],
    weights: { pattern: 20, electrical: 25, cd: 15, overlay: 0, thickness: 0, etch: 10, plasma: 0, residue: 15, particle: 5, environment: 0 }
  },
  {
    name: "線路斷路",
    en: "Open",
    family: "Lithography / Etch / CMP",
    stage: "Photo, etch, CMP, metal",
    cause: "過蝕刻、光阻附著力不足、局部 particle mask、金屬薄膜 discontinuity 或 CMP dishing/erosion 造成導線中斷。",
    evidence: "open fail、CD 偏小、etch depth 過深、metal thickness 偏薄、particle 遮蔽。",
    solution: "降低 etch overrun 並校正 endpoint；改善 HMDS/adhesion；檢查 deposition coverage；調整 CMP pressure/slurry/selectivity；加強 particle control。",
    question: ["請補 continuity map 與斷點 SEM。", "請輸入 etch depth 與金屬厚度。", "via/contact resistance 是否呈現局部高阻？"],
    weights: { pattern: 18, electrical: 25, cd: 15, overlay: 0, thickness: 10, etch: 15, plasma: 0, residue: 0, particle: 10, environment: 0 }
  },
  {
    name: "層間偏移",
    en: "Misalignment",
    family: "Lithography Overlay",
    stage: "Alignment, exposure",
    cause: "alignment mark 污損、mark erosion、stage calibration drift、thermal expansion、wafer chucking 或 reticle error 導致 overlay 偏移。",
    evidence: "overlay 超規、alignment mark 污染、X/Y 偏移、rotation 或 magnification error。",
    solution: "清潔與重建 alignment mark；執行 scanner matching 與 stage calibration；導入 APC overlay feedback；檢查 chuck flatness 與 wafer thermal history。",
    question: ["請輸入 overlay X/Y error、rotation 與 magnification。", "alignment mark 是否有污染或蝕刻損傷？", "偏移是否集中在特定 scanner 或 chuck？"],
    weights: { pattern: 15, electrical: 5, cd: 0, overlay: 35, thickness: 0, etch: 0, plasma: 0, residue: 5, particle: 0, environment: 5 }
  },
  {
    name: "關鍵尺寸不均",
    en: "CD Uniformity",
    family: "Lithography / Bake / Etch",
    stage: "Coat, bake, expose, develop, etch",
    cause: "塗佈轉速不穩、PEB 溫度不均、曝光 dose/focus non-uniformity、顯影負載效應或 etch microloading 造成 CD across wafer 變異。",
    evidence: "CD 3 sigma 高、center-edge pattern、PEB/chuck 溫度不均、dose/focus 不均。",
    solution: "校正 coater spin speed、hot plate uniformity、scanner dose/focus map；調整 develop puddle 與 etch uniformity；建立 CD APC feedback。",
    question: ["請補 CD mean/range/3 sigma。", "wafer map 是 center-edge、ring 還是 slit/field pattern？", "PEB 或 scanner focus map 是否有對應異常？"],
    weights: { pattern: 15, electrical: 5, cd: 35, overlay: 0, thickness: 5, etch: 10, plasma: 0, residue: 0, particle: 0, environment: 5 }
  },
  {
    name: "電漿損傷",
    en: "Plasma Charge Damage",
    family: "Plasma / Electrical",
    stage: "Etch, ash, plasma clean",
    cause: "高 RF power、chamber non-uniformity、antenna effect、charging imbalance 或 grounding 不佳，使閘極氧化層累積電荷。",
    evidence: "leakage 高、Vt shift、breakdown 低、plasma step 後發生、antenna ratio 高。",
    solution: "降低 RF bias/power 或改善 ramp；優化 antenna diode/layout rule；調整 plasma density uniformity；檢查 chuck/ESC grounding 與 endpoint overrun。",
    question: ["請補 leakage、TDDB/GOI 或 Vt shift。", "高 antenna ratio layout 是否更嚴重？", "異常是否只在特定 plasma recipe 或 chamber？"],
    weights: { pattern: 0, electrical: 35, cd: 0, overlay: 0, thickness: 0, etch: 10, plasma: 30, residue: 0, particle: 0, environment: 0 }
  },
  {
    name: "顯影後殘渣",
    en: "Scum / Residue",
    family: "Lithography / Clean",
    stage: "Develop, rinse, descum",
    cause: "顯影液濃度或時間不足、曝光不足、rinse 不充分、光阻交聯或底部 foot 造成薄層殘留。",
    evidence: "residue detected、develop 後殘留、contact/via 開口不乾淨、post-clean 改善。",
    solution: "增加 develop/rinse 時間或流量；調整 exposure dose；加入 O2 descum；檢查 developer normality、溫度與 nozzle 狀態。",
    question: ["SEM 是否看到開口底部薄膜殘留？", "請比較 O2 descum 前後缺陷量。", "developer 濃度、溫度、時間是否偏離 baseline？"],
    weights: { pattern: 18, electrical: 10, cd: 10, overlay: 0, thickness: 0, etch: 5, plasma: 0, residue: 35, particle: 0, environment: 5 }
  },
  {
    name: "金屬電化學腐蝕",
    en: "Corrosion",
    family: "Wet Chemistry / Metal",
    stage: "Wet clean, strip, queue time",
    cause: "氯離子、氟離子、水分或殘留化學品在金屬表面形成電化學反應，常受濕度與等待時間影響。",
    evidence: "metal pitting、Cl/F residue、濕度高、queue time 長、sheet resistance 變差。",
    solution: "加入 in-situ 去氯/去氟清洗；縮短 queue time；強化 DI rinse/dry；控制濕度；檢查 strip chemistry 與金屬 passivation。",
    question: ["請輸入 Cl/F 殘留或表面分析結果。", "queue time 與濕度是否高於基準？", "腐蝕是否在 wet clean 或 strip 後惡化？"],
    weights: { pattern: 15, electrical: 15, cd: 0, overlay: 0, thickness: 10, etch: 0, plasma: 0, residue: 10, particle: 0, environment: 25 }
  },
  {
    name: "剝離",
    en: "Peeling",
    family: "Film / Adhesion / Stress",
    stage: "Deposition, CMP, thermal, wet clean",
    cause: "薄膜內應力過高、前清洗不足、表面污染、水氣吸附、熱膨脹不匹配或 plasma/wet clean 損傷界面。",
    evidence: "film delamination、adhesion 差、stress 高、edge peel、particle burst。",
    solution: "降低薄膜 stress；改善 pre-clean 與 dehydration bake；加入 adhesion layer；調整 deposition temperature/power；檢查 CMP 與 wet clean stress。",
    question: ["請輸入 film stress、厚度與 tape test 結果。", "剝離集中在 edge 還是整片？", "前清洗、dehydration bake 或 deposition recipe 是否變更？"],
    weights: { pattern: 20, electrical: 5, cd: 0, overlay: 0, thickness: 15, etch: 0, plasma: 5, residue: 5, particle: 15, environment: 10 }
  },
  {
    name: "接觸孔或通孔未開",
    en: "Contact / Via Not Open",
    family: "Lithography / Etch / Clean",
    stage: "Contact/via lithography, etch, clean",
    cause: "contact 或 via CD 偏小、overlay 偏移、etch stop 殘留、polymer residue、底部 scum 或 endpoint 不足，造成孔洞未完全打開。",
    evidence: "via chain open、contact resistance 高、bottom residue、etch depth 不足、overlay 偏移。",
    solution: "調整 contact/via CD 與 exposure dose；校正 overlay；延長 etch 或優化 endpoint；增加 polymer strip/clean；檢查 barrier/liner coverage。",
    question: ["請補 via/contact resistance map。", "請做 cross-section SEM 確認底部是否打開。", "請比較 etch depth、bottom residue 與 overlay 資料。"],
    weights: { pattern: 12, electrical: 30, cd: 15, overlay: 10, thickness: 0, etch: 20, plasma: 0, residue: 20, particle: 5, environment: 0 }
  },
  {
    name: "顆粒污染",
    en: "Particle Contamination",
    family: "Environment / Tool",
    stage: "Any process step",
    cause: "chamber flaking、FOUP/robot contamination、chemical particles、filter failure、CMP slurry residue 或環境微粒造成隨機缺陷。",
    evidence: "particle count 高、random defect map、tool/chamber correlation、post-PM spike。",
    solution: "追蹤 tool commonality；執行 chamber clean/seasoning；檢查 filter、FOUP、robot blade；強化 CMP clean 與 particle monitor。",
    question: ["請輸入 defect map 與 particle size/count。", "是否集中在特定 tool、chamber 或 PM 後？", "請補缺陷 material analysis。"],
    weights: { pattern: 10, electrical: 10, cd: 0, overlay: 0, thickness: 0, etch: 0, plasma: 0, residue: 5, particle: 35, environment: 10 }
  },
  {
    name: "薄膜厚度不均",
    en: "Film Thickness Non-uniformity",
    family: "Deposition / CMP",
    stage: "CVD, PVD, ALD, CMP",
    cause: "gas flow、plasma density、temperature、target erosion、CMP pad/slurry/pressure 不均，造成 across-wafer 或 wafer-to-wafer 厚度變異。",
    evidence: "thickness NU 高、center-edge/ring pattern、sheet resistance variation、tool chamber signature。",
    solution: "校正 gas distribution、temperature 與 target condition；調整 CMP pad conditioning/pressure/slurry；導入 thickness APC 與 chamber matching。",
    question: ["請補 thickness mean/range/NU%。", "請比較 sheet resistance map 與 thickness map。", "是否只發生在特定 chamber 或 CMP head？"],
    weights: { pattern: 10, electrical: 10, cd: 5, overlay: 0, thickness: 35, etch: 5, plasma: 0, residue: 0, particle: 0, environment: 5 }
  },
  {
    name: "微刮傷",
    en: "Micro-scratch",
    family: "CMP / Handling",
    stage: "CMP, wafer handling, clean",
    cause: "CMP pad debris、slurry agglomeration、brush clean 異常、robot blade 或 wafer handling 接觸造成表面線狀刮傷。",
    evidence: "scratch pattern、CMP 後增加、slurry particle 偏大、brush/handling correlation。",
    solution: "更換或 condition CMP pad；檢查 slurry filter 與粒徑；調整 brush clean 壓力；檢查 robot blade/contact points。",
    question: ["請確認 scratch 方向與位置。", "是否與 CMP tool、brush current 或 slurry lot 有關？", "請檢查 robot blade 接觸點。"],
    weights: { pattern: 30, electrical: 5, cd: 0, overlay: 0, thickness: 10, etch: 0, plasma: 0, residue: 0, particle: 20, environment: 0 }
  },
  {
    name: "CMP 凹陷或侵蝕",
    en: "CMP Dishing / Erosion",
    family: "CMP",
    stage: "CMP",
    cause: "CMP pressure、slurry selectivity、pattern density loading、pad wear 或 over-polish 造成局部凹陷、侵蝕與厚度損失。",
    evidence: "thickness loss、Rs variation、open/high resistance、pattern-density correlation。",
    solution: "調整 polish time、downforce、slurry selectivity 與 pad conditioning；檢查 dummy fill 與 pattern density；建立 CMP endpoint/APC。",
    question: ["請補 post-CMP thickness 與 Rs map。", "異常是否與高/低 pattern density 區域相關？", "請確認 pad life、slurry lot 與 over-polish time。"],
    weights: { pattern: 15, electrical: 15, cd: 0, overlay: 0, thickness: 30, etch: 0, plasma: 0, residue: 0, particle: 10, environment: 0 }
  },
  {
    name: "線邊粗糙",
    en: "Line Edge Roughness",
    family: "Lithography / Etch",
    stage: "Photo, develop, etch",
    cause: "光阻材料、曝光 shot noise、PEB/顯影不穩、etch plasma roughening 或 mask roughness 造成 line edge variation。",
    evidence: "LER/LWR 高、CD variation、line profile rough、etch 後粗糙度放大。",
    solution: "優化 resist/process window、PEB uniformity、developer condition；降低 etch roughening；檢查 mask quality 與 OPC。",
    question: ["請補 LER/LWR 或 CD-SEM profile。", "粗糙度是在 develop 後就存在，還是 etch 後放大？", "是否與特定 pitch 或 pattern density 有關？"],
    weights: { pattern: 20, electrical: 5, cd: 30, overlay: 0, thickness: 0, etch: 15, plasma: 5, residue: 0, particle: 0, environment: 0 }
  },
  {
    name: "圖形倒塌",
    en: "Pattern Collapse",
    family: "Lithography / Wet Process",
    stage: "Develop, rinse, dry",
    cause: "高 aspect ratio resist pattern 在 rinse/dry 表面張力、光阻機械強度不足或 CD/space 過小時倒塌。",
    evidence: "dense line collapse、CD/space 異常、post-develop/rinse 後出現、可能伴隨 bridging 或 open。",
    solution: "調整 resist thickness 與 mechanical strength；優化 rinse/dry，導入 surfactant 或 low surface tension dry；調整 pattern aspect ratio。",
    question: ["請確認倒塌是否在 develop/rinse 後出現。", "請補 resist thickness、line/space CD 與 aspect ratio。", "是否集中在 dense pattern？"],
    weights: { pattern: 30, electrical: 15, cd: 20, overlay: 0, thickness: 5, etch: 0, plasma: 0, residue: 10, particle: 0, environment: 5 }
  },
  {
    name: "金屬空洞",
    en: "Metal Void",
    family: "Metal Deposition / Electrofill",
    stage: "PVD, CVD, electrofill, anneal",
    cause: "seed coverage 不足、electrofill chemistry 異常、via/trench high aspect ratio 填充不良或 anneal/stress migration 造成空洞。",
    evidence: "open/high resistance、metal thickness abnormal、via chain fail、cross-section void。",
    solution: "改善 seed/liner coverage；調整 electrofill additive 與 current waveform；優化 pre-clean 與 anneal；檢查 high aspect ratio layout。 ",
    question: ["請補 cross-section SEM/TEM。", "請輸入 via chain resistance 與 metal thickness。", "是否與特定 aspect ratio 或 electrofill bath 相關？"],
    weights: { pattern: 15, electrical: 30, cd: 5, overlay: 0, thickness: 20, etch: 0, plasma: 0, residue: 5, particle: 5, environment: 5 }
  }
];

const state = {
  ...Object.fromEntries(metrics.map((metric) => [metric.key, ""])),
  morphology: "none"
};
const featureList = document.querySelector("#featureList");
const rankedResults = document.querySelector("#rankedResults");
const panels = {
  questions: document.querySelector("#questionsPanel"),
  solutions: document.querySelector("#solutionsPanel"),
  rules: document.querySelector("#rulesPanel")
};

function scoreFromThresholds(rawValue, metric) {
  if (rawValue === "" || rawValue === null || Number.isNaN(Number(rawValue))) return null;
  const value = metric.absolute ? Math.abs(Number(rawValue)) : Number(rawValue);
  let score = 0;
  for (const threshold of metric.thresholds) {
    if (value >= threshold) score += 1;
  }
  return Math.min(score, 5);
}

function buildEvidenceScores() {
  const scores = {
    pattern: 0,
    electrical: 0,
    cd: 0,
    overlay: 0,
    thickness: 0,
    etch: 0,
    plasma: 0,
    residue: 0,
    particle: 0,
    environment: 0
  };

  metrics.forEach((metric) => {
    const score = scoreFromThresholds(state[metric.key], metric);
    if (score === null) return;
    scores[metric.evidenceKey] = Math.max(scores[metric.evidenceKey], score);
  });

  const morphology = state.morphology;
  const boosts = morphologyBoosts[morphology] || {};
  Object.entries(boosts).forEach(([key, value]) => {
    scores[key] = Math.max(scores[key], value);
  });

  return scores;
}

function formatPct(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function thresholdText(metric) {
  return metric.thresholds.map((item, index) => `${index + 1}分>=${item}${metric.unit}`).join(" / ");
}

function formatValue(value, metric) {
  if (value === "" || value === null || Number.isNaN(Number(value))) return "-";
  const number = Number(value);
  const decimals = String(metric.step).includes(".") ? String(metric.step).split(".")[1].length : 0;
  return `${number.toFixed(decimals)} ${metric.unit}`;
}

function thresholdMarkers(metric) {
  const span = metric.max - metric.min;
  return metric.thresholds
    .filter((threshold) => threshold >= metric.min && threshold <= metric.max)
    .map((threshold, index) => {
      const left = ((threshold - metric.min) / span) * 100;
      return `<span class="threshold-marker" style="left:${left}%"><i></i><b>${index + 1}</b></span>`;
    })
    .join("");
}

function scoreAllDefects() {
  const evidenceScores = buildEvidenceScores();
  const scored = defects.map((defect) => {
    const raw = Object.entries(evidenceScores).reduce((sum, [key, score]) => sum + score * (defect.weights[key] || 0), 0);
    return { ...defect, raw, evidenceScores };
  });
  const total = scored.reduce((sum, item) => sum + item.raw, 0);
  return scored
    .map((item) => ({ ...item, probability: total ? item.raw / total : 0 }))
    .sort((a, b) => b.probability - a.probability);
}

function scoreDefects() {
  return scoreAllDefects().slice(0, 3);
}

function renderFeatures() {
  featureList.innerHTML = `
    ${metrics
      .map((metric) => {
        const score = scoreFromThresholds(state[metric.key], metric);
        return `
          <article class="feature-item">
            <div class="feature-copy">
              <strong>${metric.label} <span class="unit">(${metric.unit})</span></strong>
              <span>${metric.hint}</span>
              <small>${metric.min}${metric.unit} 到 ${metric.max}${metric.unit}；${thresholdText(metric)}</small>
            </div>
            <div class="metric-control">
              <div class="metric-value-row">
                <output id="value-${metric.key}">${formatValue(state[metric.key], metric)}</output>
                <span class="score-badge" id="badge-${metric.key}">${score === null ? "-" : score}</span>
              </div>
              <div class="range-wrap">
                <input type="range" min="${metric.min}" max="${metric.max}" step="${metric.step}" value="${state[metric.key] === "" ? metric.min : state[metric.key]}" data-metric="${metric.key}" aria-label="${metric.label}" />
                <div class="threshold-track" aria-hidden="true">${thresholdMarkers(metric)}</div>
              </div>
              <div class="range-labels"><span>${metric.min}</span><span>${metric.max} ${metric.unit}</span></div>
            </div>
          </article>
        `;
      })
      .join("")}
    <article class="feature-item morphology-item">
      <div class="feature-copy">
        <strong>選填：SEM/AOI review 後的型貌分類</strong>
        <span>初判時可以保持 Unknown。若後續 review 已確認線路相連、開口殘留、腐蝕、剝離等型貌，再補這個欄位提高診斷信心。</span>
      </div>
      <label class="metric-control">
        <select id="morphologySelect" aria-label="SEM/AOI review 後的型貌分類">
          <option value="none">Unknown / 尚未 review</option>
          <option value="bridge">線路相連 / Bridge-like</option>
          <option value="open">線路中斷 / Open-like</option>
          <option value="residue">開口殘留 / Residue-like</option>
          <option value="shift">層間偏移 / Shifted pattern</option>
          <option value="corrosion">金屬腐蝕 / Corrosion-like</option>
          <option value="peel">薄膜剝離 / Peeling-like</option>
          <option value="scratch">刮傷 / Scratch-like</option>
          <option value="randomParticle">隨機顆粒 / Random particles</option>
        </select>
      </label>
    </article>
  `;
  document.querySelector("#morphologySelect").value = state.morphology;
}

function renderResults(top) {
  rankedResults.innerHTML = top
    .map(
      (item, index) => `
        <article class="result-card">
          <div class="rank">${index + 1}</div>
          <div class="result-body">
            <div class="result-head">
              <h2>${item.name} <span lang="en">(${item.en})</span></h2>
              <span class="probability">${formatPct(item.probability)}</span>
            </div>
            <p>${item.evidence}</p>
            <div class="meter" aria-hidden="true"><span style="--pct: ${Math.round(item.probability * 100)}%"></span></div>
          </div>
        </article>
      `
    )
    .join("");
}

function renderPanels(top, allResults = top) {
  if (!top.length || top[0].probability === 0) {
    Object.values(panels).forEach((panel) => {
      panel.innerHTML = `<p class="empty-state">請先輸入實際量測值。系統會根據門檻表自動換算內部 evidence score，再輸出前三名可能原因。</p>`;
    });
    return;
  }

  const evidenceScores = buildEvidenceScores();
  const scoreLines = Object.entries(evidenceScores)
    .filter(([, score]) => score > 0)
    .map(([key, score]) => `<li>${key}: ${score} / 5</li>`)
    .join("");
  const fullRankingRows = allResults
    .map(
      (item, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${item.name}<br><span>${item.en}</span></td>
          <td>${formatPct(item.probability)}</td>
          <td>${item.raw.toFixed(1)}</td>
          <td>${item.family}</td>
        </tr>
      `
    )
    .join("");

  panels.questions.innerHTML = `<div class="detail-grid">${top
    .map(
      (item) => `
        <article class="info-block">
          <h3>${item.name}</h3>
          <ul>${item.question.map((q) => `<li>${q}</li>`).join("")}</ul>
        </article>
      `
    )
    .join("")}</div>`;

  panels.solutions.innerHTML = `<div class="detail-grid">${top
    .map(
      (item) => `
        <article class="info-block">
          <h3>${item.name}</h3>
          <p><strong>形成原因：</strong>${item.cause}</p>
          <p><strong>改善方法：</strong>${item.solution}</p>
        </article>
      `
    )
    .join("")}</div>`;

  panels.rules.innerHTML = `
    <div class="detail-grid">
      <article class="info-block">
        <h3>量測值轉換後的證據分數</h3>
        <ul>${scoreLines || "<li>尚無有效量測值</li>"}</ul>
      </article>
      ${top
        .map(
          (item) => `
            <article class="info-block">
              <h3>${item.name}</h3>
              <p><strong>製程族群：</strong>${item.family}</p>
              <p><strong>常見站點：</strong>${item.stage}</p>
              <p><strong>加權分數：</strong>${item.raw.toFixed(1)}</p>
            </article>
          `
        )
        .join("")}
    </div>
    <div class="full-ranking-wrap">
      <h3>全部候選缺陷排序</h3>
      <p>主畫面只顯示前三名；這裡列出目前知識庫中的所有候選缺陷，方便工程師檢查其他可能性。</p>
      <table class="full-ranking-table">
        <thead>
          <tr>
            <th>排名</th>
            <th>候選缺陷</th>
            <th>機率</th>
            <th>加權分數</th>
            <th>製程族群</th>
          </tr>
        </thead>
        <tbody>${fullRankingRows}</tbody>
      </table>
    </div>`;
}

function drawWafer(top) {
  const canvas = document.querySelector("#waferCanvas");
  const ctx = canvas.getContext("2d");
  const pattern = document.querySelector("#mapPattern").value;
  const width = canvas.width;
  const center = width / 2;
  const radius = width * 0.42;
  ctx.clearRect(0, 0, width, width);
  ctx.fillStyle = "#f7fafb";
  ctx.fillRect(0, 0, width, width);
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#dce7ee";
  ctx.fill();
  ctx.strokeStyle = "#7892a4";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, radius - 4, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = "rgba(120, 146, 164, 0.35)";
  ctx.lineWidth = 1;
  for (let x = center - radius; x <= center + radius; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, center - radius);
    ctx.lineTo(x, center + radius);
    ctx.stroke();
  }
  for (let y = center - radius; y <= center + radius; y += 26) {
    ctx.beginPath();
    ctx.moveTo(center - radius, y);
    ctx.lineTo(center + radius, y);
    ctx.stroke();
  }

  const evidenceScores = buildEvidenceScores();
  const intensity = Math.min(1, Object.values(evidenceScores).reduce((sum, score) => sum + score, 0) / 24);
  const count = Math.max(12, Math.round(90 * intensity));
  const colors = ["#b83f3f", "#c27a1a", "#287271", "#6a5a9f"];
  for (let i = 0; i < count; i += 1) {
    let angle = Math.random() * Math.PI * 2;
    let distance = Math.sqrt(Math.random()) * radius * 0.9;
    if (pattern === "edge") distance = radius * (0.78 + Math.random() * 0.16);
    if (pattern === "ring") distance = radius * (0.48 + Math.random() * 0.08);
    if (pattern === "center-edge") distance = i % 2 ? radius * (0.2 + Math.random() * 0.18) : radius * (0.75 + Math.random() * 0.14);
    if (pattern === "die-to-die") {
      angle = Math.PI / 4 + (Math.random() - 0.5) * 0.7;
      distance = Math.random() * radius * 0.9;
    }
    if (pattern === "wafer-to-wafer") {
      angle = Math.PI * 1.25 + (Math.random() - 0.5) * 1.1;
      distance = radius * (0.35 + Math.random() * 0.5);
    }
    const x = center + Math.cos(angle) * distance;
    const y = center + Math.sin(angle) * distance;
    ctx.beginPath();
    ctx.arc(x, y, 3.2 + Math.random() * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.35 + intensity * 0.5;
    ctx.fill();
  }
  ctx.restore();

  ctx.globalAlpha = 1;
  ctx.fillStyle = "#13212e";
  ctx.font = "700 18px Arial";
  ctx.fillText(top[0]?.en || "No diagnosis", 24, 34);
  ctx.font = "13px Arial";
  ctx.fillStyle = "#637083";
  ctx.fillText(`Map: ${pattern}`, 24, 56);
}

function update() {
  const allResults = scoreAllDefects();
  const top = allResults.slice(0, 3);
  const evidenceScores = buildEvidenceScores();
  const strength = Object.values(evidenceScores).reduce((sum, score) => sum + score, 0);
  const confidence = top[0]?.probability || 0;
  document.querySelector("#topConfidence").textContent = formatPct(confidence);
  document.querySelector("#inputStrength").textContent = `${strength} / 50`;
  document.querySelector("#statusText").textContent =
    strength === 0 ? "尚未輸入資料" : confidence < 0.45 ? "信心偏低，建議進階排查" : "可進行初步判斷";
  renderResults(top);
  renderPanels(top, allResults);
  drawWafer(top);
}

renderFeatures();
update();

featureList.addEventListener("input", (event) => {
  const target = event.target;
  if (!target.matches("input[type='range'][data-metric]")) return;
  state[target.dataset.metric] = target.value;
  const metric = metrics.find((item) => item.key === target.dataset.metric);
  const score = scoreFromThresholds(target.value, metric);
  document.querySelector(`#badge-${target.dataset.metric}`).textContent = score === null ? "-" : score;
  document.querySelector(`#value-${target.dataset.metric}`).textContent = formatValue(target.value, metric);
  update();
});

featureList.addEventListener("change", (event) => {
  const target = event.target;
  if (target.id !== "morphologySelect") return;
  state.morphology = target.value;
  update();
});

document.querySelector("#mapPattern").addEventListener("change", () => {
  update();
});

document.querySelector("#resetBtn").addEventListener("click", () => {
  metrics.forEach((metric) => {
    state[metric.key] = "";
  });
  state.morphology = "none";
  document.querySelector("#mapPattern").value = "unknown";
  renderFeatures();
  update();
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".detail-panel").forEach((panel) => panel.classList.remove("active"));
    tab.classList.add("active");
    document.querySelector(`#${tab.dataset.tab}Panel`).classList.add("active");
  });
});
