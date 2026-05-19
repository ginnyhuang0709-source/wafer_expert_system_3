import streamlit as st


st.set_page_config(
    page_title="Advanced Wafer Fab Defect Expert System",
    layout="wide",
)

st.markdown(
    """
    <style>
    .block-container { padding-top: 2rem; }
    .diagnosis-card {
        border: 1px solid #d5dde5;
        border-left: 6px solid #287271;
        border-radius: 8px;
        padding: 15px 16px;
        margin-bottom: 14px;
        background: #fff;
        box-shadow: 0 10px 26px rgba(22, 34, 51, 0.08);
    }
    .diagnosis-card h3 { margin: 0 0 6px 0; color: #12355b; }
    .diagnosis-card .probability { color: #12355b; font-size: 26px; font-weight: 800; }
    .diagnosis-card .meta { color: #637083; font-size: 14px; line-height: 1.55; }
    .section-note { color: #637083; line-height: 1.6; margin-top: -0.4rem; }
    .wafer-card {
        border: 1px solid #d5dde5;
        border-radius: 8px;
        background: #fff;
        padding: 18px;
        box-shadow: 0 10px 26px rgba(22, 34, 51, 0.08);
        margin-top: 12px;
    }
    .wafer-card h3 { margin: 0 0 4px 0; color: #12355b; }
    .wafer-card p { margin: 0 0 12px 0; color: #637083; line-height: 1.45; }
    .wafer-visual { max-width: 440px; margin: 0 auto; }
    </style>
    """,
    unsafe_allow_html=True,
)


METRICS = [
    ("short_ppm", "electrical", "Short fail rate", "ppm", 0.0, 5000.0, 10.0, [10, 50, 200, 1000, 3000], "短路失效率，對 Bridging 類缺陷特別敏感。", False),
    ("open_ppm", "electrical", "Open fail rate", "ppm", 0.0, 5000.0, 10.0, [10, 50, 200, 1000, 3000], "斷路、contact/via open 類電性異常。", False),
    ("leakage_ratio", "electrical", "Leakage vs baseline", "x", 1.0, 12.0, 0.1, [1.2, 1.5, 2, 5, 10], "漏電相對 baseline 的倍數。", False),
    ("cd_3sigma", "cd", "CD 3 sigma", "nm", 0.0, 10.0, 0.1, [1, 2, 3, 5, 8], "關鍵尺寸 3 sigma 或同等 CDU 指標。", False),
    ("overlay_error", "overlay", "Overlay total error", "nm", 0.0, 10.0, 0.1, [1, 2, 3, 5, 8], "Overlay X/Y 合成誤差或最大 overlay error。", False),
    ("thickness_nu", "thickness", "Film thickness NU", "%", 0.0, 10.0, 0.1, [1, 2, 3, 5, 8], "薄膜厚度 non-uniformity。", False),
    ("etch_error", "etch", "Etch depth error", "%", -15.0, 15.0, 0.5, [1, 2, 5, 8, 12], "蝕刻深度相對 target 的偏差，系統取絕對值。", True),
    ("plasma_delta", "plasma", "RF power / bias deviation", "%", -25.0, 25.0, 0.5, [2, 5, 8, 12, 20], "RF power、bias 或 plasma time 相對 baseline 的偏差。", True),
    ("residue_nm", "residue", "Residue / scum thickness", "nm", 0.0, 15.0, 0.1, [0.5, 1, 2, 5, 10], "顯影後殘留、polymer residue 或底部殘膜厚度。", False),
    ("particle_count", "particle", "Added particle count", "counts/cm2", 0.0, 1.0, 0.01, [0.02, 0.05, 0.1, 0.3, 0.8], "相對 baseline 新增粒子數或 killer defect density。", False),
    ("queue_time", "environment", "Queue time after wet step", "hr", 0.0, 24.0, 0.5, [1, 2, 4, 8, 16], "wet clean、strip、metal exposure 後等待時間。", False),
    ("humidity", "environment", "Relative humidity", "%", 20.0, 80.0, 1.0, [35, 40, 45, 55, 65], "濕度越高，腐蝕、水氣吸附與剝離風險越高。", False),
]

METRIC_DICTS = [
    {
        "key": key,
        "evidence": evidence,
        "label": label,
        "unit": unit,
        "min": minimum,
        "max": maximum,
        "step": step,
        "thresholds": thresholds,
        "help": help_text,
        "absolute": absolute,
    }
    for key, evidence, label, unit, minimum, maximum, step, thresholds, help_text, absolute in METRICS
]

MORPHOLOGY_BOOSTS = {
    "Unknown / 尚未 review": {},
    "線路相連 / Bridge-like": {"pattern": 5, "electrical": 2, "residue": 1},
    "線路中斷 / Open-like": {"pattern": 4, "electrical": 3, "etch": 1},
    "開口殘留 / Residue-like": {"pattern": 3, "residue": 5, "cd": 1},
    "層間偏移 / Shifted pattern": {"pattern": 2, "overlay": 5},
    "金屬腐蝕 / Corrosion-like": {"pattern": 4, "environment": 4, "residue": 1},
    "薄膜剝離 / Peeling-like": {"pattern": 5, "thickness": 2, "particle": 2},
    "刮傷 / Scratch-like": {"pattern": 5, "particle": 3},
    "隨機顆粒 / Random particles": {"particle": 5, "pattern": 2},
}

DEFECTS = [
    {
        "name": "圖形橋接", "en": "Bridging", "family": "Lithography / Etch", "stage": "Photo, develop, etch",
        "cause": "曝光能量過高、focus drift、顯影不足、resist profile collapse、蝕刻不足或殘留造成相鄰線路連接。",
        "evidence": "short fail、線路相連、CD 偏大、顯影或蝕刻殘留。",
        "solution": "校正 scanner/stepper dose 與 focus；檢查顯影液濃度、溫度與時間；增加 descum 或 post-etch clean。",
        "question": ["SEM/optical 是否可看到兩條 line 實體相連？", "請補 line/space CD mean 與 3 sigma。", "post-clean 或 descum 後 short fail 是否下降？"],
        "weights": {"pattern": 20, "electrical": 25, "cd": 15, "overlay": 0, "thickness": 0, "etch": 10, "plasma": 0, "residue": 15, "particle": 5, "environment": 0},
    },
    {
        "name": "線路斷路", "en": "Open", "family": "Lithography / Etch / CMP", "stage": "Photo, etch, CMP, metal",
        "cause": "過蝕刻、光阻附著力不足、局部 particle mask、金屬薄膜 discontinuity 或 CMP dishing/erosion 造成導線中斷。",
        "evidence": "open fail、CD 偏小、etch depth 過深、metal thickness 偏薄、particle 遮蔽。",
        "solution": "降低 etch overrun 並校正 endpoint；改善 HMDS/adhesion；檢查 deposition coverage；調整 CMP pressure/slurry/selectivity。",
        "question": ["請補 continuity map 與斷點 SEM。", "請輸入 etch depth 與金屬厚度。", "via/contact resistance 是否呈現局部高阻？"],
        "weights": {"pattern": 18, "electrical": 25, "cd": 15, "overlay": 0, "thickness": 10, "etch": 15, "plasma": 0, "residue": 0, "particle": 10, "environment": 0},
    },
    {
        "name": "層間偏移", "en": "Misalignment", "family": "Lithography Overlay", "stage": "Alignment, exposure",
        "cause": "alignment mark 污損、mark erosion、stage calibration drift、thermal expansion、wafer chucking 或 reticle error 導致 overlay 偏移。",
        "evidence": "overlay 超規、alignment mark 污染、X/Y 偏移、rotation 或 magnification error。",
        "solution": "清潔與重建 alignment mark；執行 scanner matching 與 stage calibration；導入 APC overlay feedback。",
        "question": ["請輸入 overlay X/Y error、rotation 與 magnification。", "alignment mark 是否有污染或蝕刻損傷？", "偏移是否集中在特定 scanner 或 chuck？"],
        "weights": {"pattern": 15, "electrical": 5, "cd": 0, "overlay": 35, "thickness": 0, "etch": 0, "plasma": 0, "residue": 5, "particle": 0, "environment": 5},
    },
    {
        "name": "關鍵尺寸不均", "en": "CD Uniformity", "family": "Lithography / Bake / Etch", "stage": "Coat, bake, expose, develop, etch",
        "cause": "塗佈轉速不穩、PEB 溫度不均、曝光 dose/focus non-uniformity、顯影負載效應或 etch microloading 造成 CD across wafer 變異。",
        "evidence": "CD 3 sigma 高、center-edge pattern、PEB/chuck 溫度不均、dose/focus 不均。",
        "solution": "校正 coater spin speed、hot plate uniformity、scanner dose/focus map；調整 develop puddle 與 etch uniformity。",
        "question": ["請補 CD mean/range/3 sigma。", "wafer map 是 center-edge、ring 還是 slit/field pattern？", "PEB 或 scanner focus map 是否有對應異常？"],
        "weights": {"pattern": 15, "electrical": 5, "cd": 35, "overlay": 0, "thickness": 5, "etch": 10, "plasma": 0, "residue": 0, "particle": 0, "environment": 5},
    },
    {
        "name": "電漿損傷", "en": "Plasma Charge Damage", "family": "Plasma / Electrical", "stage": "Etch, ash, plasma clean",
        "cause": "高 RF power、chamber non-uniformity、antenna effect、charging imbalance 或 grounding 不佳，使閘極氧化層累積電荷。",
        "evidence": "leakage 高、Vt shift、breakdown 低、plasma step 後發生、antenna ratio 高。",
        "solution": "降低 RF bias/power 或改善 ramp；優化 antenna diode/layout rule；調整 plasma density uniformity；檢查 chuck/ESC grounding。",
        "question": ["請補 leakage、TDDB/GOI 或 Vt shift。", "高 antenna ratio layout 是否更嚴重？", "異常是否只在特定 plasma recipe 或 chamber？"],
        "weights": {"pattern": 0, "electrical": 35, "cd": 0, "overlay": 0, "thickness": 0, "etch": 10, "plasma": 30, "residue": 0, "particle": 0, "environment": 0},
    },
    {
        "name": "顯影後殘渣", "en": "Scum / Residue", "family": "Lithography / Clean", "stage": "Develop, rinse, descum",
        "cause": "顯影液濃度或時間不足、曝光不足、rinse 不充分、光阻交聯或底部 foot 造成薄層殘留。",
        "evidence": "residue detected、develop 後殘留、contact/via 開口不乾淨、post-clean 改善。",
        "solution": "增加 develop/rinse 時間或流量；調整 exposure dose；加入 O2 descum；檢查 developer normality、溫度與 nozzle 狀態。",
        "question": ["SEM 是否看到開口底部薄膜殘留？", "請比較 O2 descum 前後缺陷量。", "developer 濃度、溫度、時間是否偏離 baseline？"],
        "weights": {"pattern": 18, "electrical": 10, "cd": 10, "overlay": 0, "thickness": 0, "etch": 5, "plasma": 0, "residue": 35, "particle": 0, "environment": 5},
    },
    {
        "name": "金屬電化學腐蝕", "en": "Corrosion", "family": "Wet Chemistry / Metal", "stage": "Wet clean, strip, queue time",
        "cause": "氯離子、氟離子、水分或殘留化學品在金屬表面形成電化學反應，常受濕度與等待時間影響。",
        "evidence": "metal pitting、Cl/F residue、濕度高、queue time 長、sheet resistance 變差。",
        "solution": "加入 in-situ 去氯/去氟清洗；縮短 queue time；強化 DI rinse/dry；控制濕度；檢查 strip chemistry。",
        "question": ["請輸入 Cl/F 殘留或表面分析結果。", "queue time 與濕度是否高於基準？", "腐蝕是否在 wet clean 或 strip 後惡化？"],
        "weights": {"pattern": 15, "electrical": 15, "cd": 0, "overlay": 0, "thickness": 10, "etch": 0, "plasma": 0, "residue": 10, "particle": 0, "environment": 25},
    },
    {
        "name": "剝離", "en": "Peeling", "family": "Film / Adhesion / Stress", "stage": "Deposition, CMP, thermal, wet clean",
        "cause": "薄膜內應力過高、前清洗不足、表面污染、水氣吸附、熱膨脹不匹配或 plasma/wet clean 損傷界面。",
        "evidence": "film delamination、adhesion 差、stress 高、edge peel、particle burst。",
        "solution": "降低薄膜 stress；改善 pre-clean 與 dehydration bake；加入 adhesion layer；調整 deposition temperature/power。",
        "question": ["請輸入 film stress、厚度與 tape test 結果。", "剝離集中在 edge 還是整片？", "前清洗、dehydration bake 或 deposition recipe 是否變更？"],
        "weights": {"pattern": 20, "electrical": 5, "cd": 0, "overlay": 0, "thickness": 15, "etch": 0, "plasma": 5, "residue": 5, "particle": 15, "environment": 10},
    },
]

EXTRA_DEFECTS = [
    ("接觸孔或通孔未開", "Contact / Via Not Open", "Lithography / Etch / Clean", "Contact/via lithography, etch, clean", "contact/via CD 偏小、overlay 偏移、etch stop 殘留或底部 scum 造成孔洞未完全打開。", "via chain open、contact resistance 高、bottom residue、etch depth 不足。", "調整 contact/via CD 與 exposure dose；校正 overlay；優化 etch endpoint；增加 polymer strip/clean。", ["請補 via/contact resistance map。", "請做 cross-section SEM。", "請比較 etch depth、bottom residue 與 overlay。"], {"pattern": 12, "electrical": 30, "cd": 15, "overlay": 10, "thickness": 0, "etch": 20, "plasma": 0, "residue": 20, "particle": 5, "environment": 0}),
    ("顆粒污染", "Particle Contamination", "Environment / Tool", "Any process step", "chamber flaking、FOUP/robot contamination、filter failure 或環境微粒造成隨機缺陷。", "particle count 高、random defect map、tool/chamber correlation、post-PM spike。", "追蹤 tool commonality；執行 chamber clean/seasoning；檢查 filter、FOUP、robot blade。", ["請輸入 defect map 與 particle size/count。", "是否集中在特定 tool、chamber 或 PM 後？", "請補缺陷 material analysis。"], {"pattern": 10, "electrical": 10, "cd": 0, "overlay": 0, "thickness": 0, "etch": 0, "plasma": 0, "residue": 5, "particle": 35, "environment": 10}),
    ("薄膜厚度不均", "Film Thickness Non-uniformity", "Deposition / CMP", "CVD, PVD, ALD, CMP", "gas flow、plasma density、temperature、CMP pad/slurry/pressure 不均造成厚度變異。", "thickness NU 高、center-edge/ring pattern、sheet resistance variation。", "校正 gas distribution、temperature 與 target condition；調整 CMP pad conditioning/pressure/slurry。", ["請補 thickness mean/range/NU%。", "請比較 sheet resistance map 與 thickness map。", "是否只發生在特定 chamber 或 CMP head？"], {"pattern": 10, "electrical": 10, "cd": 5, "overlay": 0, "thickness": 35, "etch": 5, "plasma": 0, "residue": 0, "particle": 0, "environment": 5}),
    ("微刮傷", "Micro-scratch", "CMP / Handling", "CMP, wafer handling, clean", "CMP pad debris、slurry agglomeration、brush clean 異常或 robot blade 接觸造成表面線狀刮傷。", "scratch pattern、CMP 後增加、slurry particle 偏大、brush/handling correlation。", "更換或 condition CMP pad；檢查 slurry filter 與粒徑；調整 brush clean 壓力。", ["請確認 scratch 方向與位置。", "是否與 CMP tool、brush current 或 slurry lot 有關？", "請檢查 robot blade 接觸點。"], {"pattern": 30, "electrical": 5, "cd": 0, "overlay": 0, "thickness": 10, "etch": 0, "plasma": 0, "residue": 0, "particle": 20, "environment": 0}),
    ("CMP 凹陷或侵蝕", "CMP Dishing / Erosion", "CMP", "CMP", "CMP pressure、slurry selectivity、pattern density loading、pad wear 或 over-polish 造成厚度損失。", "thickness loss、Rs variation、open/high resistance、pattern-density correlation。", "調整 polish time、downforce、slurry selectivity 與 pad conditioning；檢查 dummy fill。", ["請補 post-CMP thickness 與 Rs map。", "異常是否與 pattern density 相關？", "請確認 pad life、slurry lot 與 over-polish time。"], {"pattern": 15, "electrical": 15, "cd": 0, "overlay": 0, "thickness": 30, "etch": 0, "plasma": 0, "residue": 0, "particle": 10, "environment": 0}),
    ("線邊粗糙", "Line Edge Roughness", "Lithography / Etch", "Photo, develop, etch", "光阻材料、曝光 shot noise、PEB/顯影不穩或 etch plasma roughening 造成 line edge variation。", "LER/LWR 高、CD variation、line profile rough、etch 後粗糙度放大。", "優化 resist/process window、PEB uniformity、developer condition；降低 etch roughening。", ["請補 LER/LWR 或 CD-SEM profile。", "粗糙度是在 develop 後就存在，還是 etch 後放大？", "是否與特定 pitch 或 pattern density 有關？"], {"pattern": 20, "electrical": 5, "cd": 30, "overlay": 0, "thickness": 0, "etch": 15, "plasma": 5, "residue": 0, "particle": 0, "environment": 0}),
    ("圖形倒塌", "Pattern Collapse", "Lithography / Wet Process", "Develop, rinse, dry", "高 aspect ratio resist pattern 在 rinse/dry 表面張力或光阻機械強度不足時倒塌。", "dense line collapse、CD/space 異常、post-develop/rinse 後出現。", "調整 resist thickness 與 mechanical strength；優化 rinse/dry；導入 low surface tension dry。", ["請確認倒塌是否在 develop/rinse 後出現。", "請補 resist thickness、line/space CD 與 aspect ratio。", "是否集中在 dense pattern？"], {"pattern": 30, "electrical": 15, "cd": 20, "overlay": 0, "thickness": 5, "etch": 0, "plasma": 0, "residue": 10, "particle": 0, "environment": 5}),
    ("金屬空洞", "Metal Void", "Metal Deposition / Electrofill", "PVD, CVD, electrofill, anneal", "seed coverage 不足、electrofill chemistry 異常或 high aspect ratio 填充不良造成空洞。", "open/high resistance、metal thickness abnormal、via chain fail、cross-section void。", "改善 seed/liner coverage；調整 electrofill additive 與 current waveform；優化 pre-clean 與 anneal。", ["請補 cross-section SEM/TEM。", "請輸入 via chain resistance 與 metal thickness。", "是否與 aspect ratio 或 electrofill bath 相關？"], {"pattern": 15, "electrical": 30, "cd": 5, "overlay": 0, "thickness": 20, "etch": 0, "plasma": 0, "residue": 5, "particle": 5, "environment": 5}),
]

for name, en, family, stage, cause, evidence, solution, question, weights in EXTRA_DEFECTS:
    DEFECTS.append({
        "name": name, "en": en, "family": family, "stage": stage,
        "cause": cause, "evidence": evidence, "solution": solution,
        "question": question, "weights": weights,
    })


def score_from_thresholds(value: float, metric: dict) -> int:
    value_to_score = abs(value) if metric.get("absolute") else value
    score = sum(value_to_score >= threshold for threshold in metric["thresholds"])
    return min(score, 5)


def build_evidence_scores(values: dict, morphology: str) -> dict:
    scores = {key: 0 for key in ["pattern", "electrical", "cd", "overlay", "thickness", "etch", "plasma", "residue", "particle", "environment"]}
    for metric in METRIC_DICTS:
        metric_score = score_from_thresholds(values[metric["key"]], metric)
        scores[metric["evidence"]] = max(scores[metric["evidence"]], metric_score)
    for evidence_key, boost in MORPHOLOGY_BOOSTS[morphology].items():
        scores[evidence_key] = max(scores[evidence_key], boost)
    return scores


def diagnose(evidence_scores: dict) -> list[dict]:
    results = []
    for defect in DEFECTS:
        raw_score = sum(evidence_scores[key] * defect["weights"].get(key, 0) for key in evidence_scores)
        results.append({**defect, "raw_score": raw_score})
    total = sum(item["raw_score"] for item in results)
    for item in results:
        item["probability"] = item["raw_score"] / total if total else 0
    return sorted(results, key=lambda item: item["probability"], reverse=True)


def threshold_caption(metric: dict) -> str:
    return " / ".join(f"{index + 1}分 >= {threshold:g}{metric['unit']}" for index, threshold in enumerate(metric["thresholds"]))


def wafer_svg(wafer_map: str, evidence_scores: dict, label: str) -> str:
    intensity = min(1.0, sum(evidence_scores.values()) / 28)
    count = max(18, int(95 * intensity))
    points = []
    colors = ["#b83f3f", "#c27a1a", "#287271", "#6a5a9f"]
    cx = cy = 220
    radius = 178

    for index in range(count):
        # Deterministic pseudo-random placement so the map is stable between reruns.
        seed = (index * 37 + 17) % 997
        angle = (seed / 997) * 6.283185307
        frac = ((index * 53 + 29) % 100) / 100
        dist = (frac ** 0.5) * radius * 0.9

        if wafer_map == "Edge":
            dist = radius * (0.78 + (((index * 19) % 100) / 100) * 0.16)
        elif wafer_map == "Ring":
            dist = radius * (0.48 + (((index * 23) % 100) / 100) * 0.08)
        elif wafer_map == "Center-edge":
            if index % 2:
                dist = radius * (0.18 + (((index * 13) % 100) / 100) * 0.18)
            else:
                dist = radius * (0.75 + (((index * 17) % 100) / 100) * 0.14)
        elif wafer_map == "Die-to-die":
            angle = 0.785 + ((((index * 31) % 100) / 100) - 0.5) * 0.8
            dist = (((index * 47) % 100) / 100) * radius * 0.9
        elif wafer_map == "Wafer-to-wafer":
            angle = 3.9 + ((((index * 29) % 100) / 100) - 0.5) * 1.1
            dist = radius * (0.35 + (((index * 41) % 100) / 100) * 0.5)

        x = cx + math_cos(angle) * dist
        y = cy + math_sin(angle) * dist
        dot_radius = 3.2 + ((index * 7) % 5)
        opacity = 0.35 + intensity * 0.5
        points.append(
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{dot_radius:.1f}" '
            f'fill="{colors[index % len(colors)]}" opacity="{opacity:.2f}" />'
        )

    grid_lines = []
    for pos in range(60, 381, 26):
        grid_lines.append(f'<line x1="{pos}" y1="42" x2="{pos}" y2="398" stroke="#7892a4" stroke-opacity="0.22" />')
        grid_lines.append(f'<line x1="42" y1="{pos}" x2="398" y2="{pos}" stroke="#7892a4" stroke-opacity="0.22" />')

    return f"""
    <svg viewBox="0 0 440 440" width="100%" role="img" aria-label="Wafer map preview">
      <rect width="440" height="440" rx="8" fill="#f7fafb" />
      <defs>
        <clipPath id="waferClip"><circle cx="220" cy="220" r="178" /></clipPath>
      </defs>
      <circle cx="220" cy="220" r="178" fill="#dce7ee" stroke="#7892a4" stroke-width="3" />
      <g clip-path="url(#waferClip)">
        {''.join(grid_lines)}
        {''.join(points)}
      </g>
      <text x="24" y="36" font-size="18" font-weight="700" fill="#13212e">{label}</text>
      <text x="24" y="58" font-size="13" fill="#637083">Map: {wafer_map}</text>
    </svg>
    """


def math_sin(value: float) -> float:
    # Small wrappers keep the top of the file dependency-light and explicit.
    import math

    return math.sin(value)


def math_cos(value: float) -> float:
    import math

    return math.cos(value)


st.title("Advanced Wafer Fab 製程缺陷專家系統")
st.markdown(
    """
    <p class="section-note">
    使用者不需要先知道缺陷種類。請先輸入已量測到的電性、CD、overlay、薄膜、蝕刻、殘留、顆粒與環境數據。
    系統會把實際數值轉成 evidence score，依專家規則加權，列出最可能的三種缺陷與完整候選排序。
    </p>
    """,
    unsafe_allow_html=True,
)

with st.sidebar:
    st.header("案例輸入")
    st.caption("初判時只需要輸入已知量測值；SEM/AOI 型貌分類可以之後再補。")
    tool_id = st.text_input("製程站點 / Tool ID", placeholder="例：Scanner A / Etcher B")
    wafer_map = st.selectbox("Wafer map 分佈", ["Unknown", "Random", "Center-edge", "Ring", "Edge", "Die-to-die", "Wafer-to-wafer"])
    timing = st.selectbox("發生時間點", ["Post-develop", "Post-etch", "Post-clean", "Post-CMP", "Electrical test"])

with st.expander("選填：SEM/AOI review 後再補充型貌分類", expanded=False):
    st.write("初判時不需要知道缺陷是什麼。這個欄位只在後續 defect review 已經看出線路相連、開口殘留、腐蝕、剝離等型貌時才填。")
    morphology = st.selectbox("SEM/AOI review 後的型貌分類", list(MORPHOLOGY_BOOSTS.keys()), help="保持 Unknown 也可以完成初步診斷。")

values = {}
st.subheader("量測數據")
st.caption("每個拉桿代表實際工程量測值。下方 evidence score 是系統依門檻表自動換算，不是人工主觀評分。")
cols = st.columns(2)
for index, metric in enumerate(METRIC_DICTS):
    with cols[index % 2]:
        values[metric["key"]] = st.slider(
            f"{metric['label']} ({metric['unit']})",
            min_value=float(metric["min"]),
            max_value=float(metric["max"]),
            value=float(metric["min"]),
            step=float(metric["step"]),
            help=metric["help"],
        )
        score = score_from_thresholds(values[metric["key"]], metric)
        st.caption(f"目前 evidence score: {score}/5 | {threshold_caption(metric)}")

evidence_scores = build_evidence_scores(values, morphology)
all_results = diagnose(evidence_scores)
top_results = all_results[:3]
input_strength = sum(evidence_scores.values())
top_confidence = top_results[0]["probability"] if top_results else 0

st.divider()
metric_cols = st.columns(3)
metric_cols[0].metric("診斷狀態", "尚未輸入資料" if input_strength == 0 else ("信心偏低" if top_confidence < 0.45 else "可初步判斷"))
metric_cols[1].metric("最高信心", f"{top_confidence * 100:.1f}%")
metric_cols[2].metric("候選缺陷數", f"{len(DEFECTS)} 種")

st.subheader("Wafer Map 視覺化")
if input_strength == 0:
    st.info("請先輸入目前已知的量測數據。若尚未做 SEM/AOI review，型貌分類保持 Unknown 即可。")
else:
    st.markdown(
        f"""
        <div class="wafer-card">
          <p>這是依目前輸入強度與 wafer map 分佈產生的示意圖，用來輔助觀察缺陷分佈型態，不代表實際量測座標。</p>
          <div class="wafer-visual">
            {wafer_svg(wafer_map, evidence_scores, top_results[0]["en"])}
          </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.subheader("前三名可能原因")
    for rank, result in enumerate(top_results, start=1):
        st.markdown(
            f"""
            <div class="diagnosis-card">
              <div style="display:flex; justify-content:space-between; gap:16px; align-items:flex-start;">
                <div>
                  <h3>{rank}. {result['name']} <span style="font-size:16px; color:#637083;">({result['en']})</span></h3>
                  <div class="meta"><strong>主要依據：</strong>{result['evidence']}</div>
                  <div class="meta" style="margin-top:8px;"><strong>常見站點：</strong>{result['stage']}</div>
                </div>
                <div class="probability">{result['probability'] * 100:.1f}%</div>
              </div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        st.progress(min(max(result["probability"], 0), 1))

tabs = st.tabs(["進階排查", "形成原因與改善", "推論依據"])

with tabs[0]:
    if input_strength == 0:
        st.write("輸入量測數據後，這裡會顯示下一步建議補量測項目。")
    else:
        st.markdown("若第一名與第二名機率接近，或最高信心偏低，建議優先完成以下補量測。")
        for result in top_results:
            with st.expander(f"{result['name']} ({result['en']})", expanded=True):
                for question in result["question"]:
                    st.write(f"- {question}")

with tabs[1]:
    if input_strength == 0:
        st.write("輸入量測數據後，這裡會顯示缺陷形成原因與改善方法。")
    else:
        for result in top_results:
            with st.expander(f"{result['name']} ({result['en']})", expanded=True):
                st.markdown(f"**形成原因：** {result['cause']}")
                st.markdown(f"**改善方法：** {result['solution']}")

with tabs[2]:
    st.markdown("### Case metadata")
    st.write({"Tool ID": tool_id or "-", "Wafer map": wafer_map, "Timing": timing, "SEM/AOI morphology": morphology})
    st.markdown("### Evidence scores")
    st.write(evidence_scores)
    st.markdown("### 全部候選缺陷排序")
    st.caption("主畫面只顯示前三名；這裡列出所有候選缺陷，方便工程師檢查其他可能性。")
    ranking_rows = [
        {
            "排名": index + 1,
            "候選缺陷": f"{item['name']} ({item['en']})",
            "機率": f"{item['probability'] * 100:.1f}%",
            "加權分數": round(item["raw_score"], 1),
            "製程族群": item["family"],
        }
        for index, item in enumerate(all_results)
    ]
    st.dataframe(ranking_rows, use_container_width=True, hide_index=True)
