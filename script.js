const statusMessage = document.getElementById('statusMessage');
const previewArea = document.getElementById('previewArea');
const previewImage = document.getElementById('previewImage');
const itemLabel = document.getElementById('itemLabel');
const categoryBadge = document.getElementById('categoryBadge');
const binRecommendation = document.getElementById('binRecommendation');
const decompositionTimeline = document.getElementById('decompositionTimeline');
const reasonText = document.getElementById('reasonText');
const compostTip = document.getElementById('compostTip');
const confidencePill = document.getElementById('confidencePill');
const decisionTree = document.getElementById('decisionTree');
const speakButton = document.getElementById('speakButton');
const stopVoiceButton = document.getElementById('stopVoiceButton');
const voiceFallback = document.getElementById('voiceFallback');
const correctionSelect = document.getElementById('correctionSelect');
const saveCorrectionBtn = document.getElementById('saveCorrectionBtn');
const correctionMessage = document.getElementById('correctionMessage');
const imageInput = document.getElementById('imageInput');
const themeToggle = document.getElementById('themeToggle');
const streakValue = document.getElementById('streakValue');
const streakDetail = document.getElementById('streakDetail');
const streakBadge = document.getElementById('streakBadge');
const reportSummary = document.getElementById('reportSummary');
const downloadReportBtn = document.getElementById('downloadReportBtn');

let model;
let lastResult = null;
const correctionStorageKey = 'biosort-corrections';
const scanHistoryStorageKey = 'biosort-scan-history';
const streakStorageKey = 'biosort-streak-state';
const themeStorageKey = 'biosort-theme';

let streakState = loadStreakState();

const categoryMap = {
  biodegradable: {
    title: 'Biodegradable',
    bin: 'Green wet bin',
    swatch: '#164c3d',
    reason: 'This item comes from plant or food matter and can break down naturally.',
    timeline: { label: '2–5 weeks', width: '42%', note: 'Banana peel-like organic waste' },
  },
  recyclable: {
    title: 'Non-biodegradable / recyclable',
    bin: 'Blue-grey dry bin',
    swatch: '#4b6475',
    reason: 'This item is made from materials that are usually reused or recycled instead of decomposing.',
    timeline: { label: 'Up to 450 years', width: '92%', note: 'Plastic bottle-like waste' },
  },
  hazardous: {
    title: 'Hazardous',
    bin: 'Red hazardous bin',
    swatch: '#9b2c2c',
    reason: 'This item can be harmful to people, animals, or the environment and needs careful disposal.',
    timeline: { label: 'Varies widely', width: '72%', note: 'Chemicals and batteries can persist' },
  },
  uncertain: {
    title: 'Needs a quick check',
    bin: 'Use the decision tree above',
    swatch: '#c97b15',
    reason: 'The model was uncertain, so BioSort uses a simple decision tree to guide the category.',
    timeline: { label: 'Depends on the item', width: '34%', note: 'A quick check is better than a guess' },
  },
};

const keywordDictionary = {
  biodegradable: [
    'banana', 'fruit', 'apple', 'orange', 'peel', 'food', 'vegetable', 'leaf', 'wood', 'paper', 'cardboard', 'egg', 'meat', 'bone', 'bread', 'coffee', 'tea', 'plant', 'flower', 'grass', 'cloth', 'cotton', 'jute'
  ],
  recyclable: [
    'bottle', 'plastic', 'container', 'can', 'tin', 'metal', 'glass', 'jar', 'box', 'cup', 'wrapper', 'carton', 'aluminum', 'steel', 'nylon', 'polyester', 'packaging'
  ],
  hazardous: [
    'battery', 'medicine', 'drug', 'paint', 'chemical', 'cleaner', 'bleach', 'oil', 'toxic', 'pesticide', 'insecticide', 'fluorescent', 'thermometer', 'spray', 'motor', 'laser', 'lithium', 'mercury', 'needle', 'syringe'
  ],
};

const decisionTreeSteps = [
  'Does it come from a plant, animal, or food source?',
  'Is it mostly packaging, plastic, glass, or metal?',
  'Could it leak chemicals, batteries, medicines, or sharp waste?',
];

function showStatus(message) {
  statusMessage.textContent = message;
}

function setPreviewImage(file) {
  const reader = new FileReader();
  reader.onload = () => {
    previewImage.src = reader.result;
    previewImage.hidden = false;
    previewArea.innerHTML = '';
    previewArea.appendChild(previewImage);
  };
  reader.readAsDataURL(file);
}

async function loadModel() {
  try {
    showStatus('Loading recognition model…');
    model = await mobilenet.load();
    showStatus('Model ready. Upload or capture an item photo.');
  } catch (error) {
    console.error(error);
    showStatus("Couldn't load the model — check your internet connection");
  }
}

function loadCorrections() {
  try {
    return JSON.parse(localStorage.getItem(correctionStorageKey) || '{}');
  } catch (error) {
    console.error(error);
    return {};
  }
}

function saveCorrection(itemName, category) {
  const corrections = loadCorrections();
  corrections[itemName.toLowerCase()] = category;
  localStorage.setItem(correctionStorageKey, JSON.stringify(corrections));
}

function getCorrectionForLabel(label) {
  const corrections = loadCorrections();
  const normalized = label.toLowerCase();
  return corrections[normalized] || null;
}

function classifyFromLabel(label) {
  const correction = getCorrectionForLabel(label);
  if (correction) {
    return correction;
  }

  const lowered = label.toLowerCase();
  for (const [category, words] of Object.entries(keywordDictionary)) {
    if (words.some((word) => lowered.includes(word))) {
      return category;
    }
  }

  return null;
}

function loadStreakState() {
  try {
    return JSON.parse(localStorage.getItem(streakStorageKey) || '{"currentStreak":0,"lastScanDate":"","totalScans":0}');
  } catch (error) {
    console.error(error);
    return { currentStreak: 0, lastScanDate: '', totalScans: 0 };
  }
}

function saveStreakState() {
  localStorage.setItem(streakStorageKey, JSON.stringify(streakState));
}

function getDateKey(date) {
  return date.toISOString().slice(0, 10);
}

function getDayDifference(a, b) {
  const first = new Date(a);
  const second = new Date(b);
  const differenceInDays = Math.round((first - second) / (1000 * 60 * 60 * 24));
  return differenceInDays;
}

function updateStreak() {
  const today = getDateKey(new Date());
  if (!streakState.lastScanDate) {
    streakState.currentStreak = 1;
  } else if (streakState.lastScanDate === today) {
    return;
  } else if (getDayDifference(today, streakState.lastScanDate) === 1) {
    streakState.currentStreak += 1;
  } else {
    streakState.currentStreak = 1;
  }

  streakState.lastScanDate = today;
  streakState.totalScans += 1;
  saveStreakState();
  renderStreak();
}

function getStreakBadgeLabel(streak) {
  if (streak >= 7) return 'Eco Ranger';
  if (streak >= 3) return 'Compost Scout';
  if (streak >= 2) return 'Green Starter';
  return 'First Steps';
}

function renderStreak() {
  const label = `${streakState.currentStreak} day${streakState.currentStreak === 1 ? '' : 's'}`;
  streakValue.textContent = label;
  streakBadge.textContent = getStreakBadgeLabel(streakState.currentStreak);
  streakDetail.textContent = streakState.totalScans
    ? `You’ve scanned ${streakState.totalScans} item${streakState.totalScans === 1 ? '' : 's'} so far.`
    : 'Scan a few items to build momentum.';
}

function loadScanHistory() {
  try {
    return JSON.parse(localStorage.getItem(scanHistoryStorageKey) || '[]');
  } catch (error) {
    console.error(error);
    return [];
  }
}

function saveScanHistory(history) {
  localStorage.setItem(scanHistoryStorageKey, JSON.stringify(history.slice(-120)));
}

function logScan(category, label) {
  const history = loadScanHistory();
  history.push({ date: new Date().toISOString(), category, label });
  saveScanHistory(history);
  renderWeeklyReport();
}

function getWeeklySummary() {
  const history = loadScanHistory();
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 6);
  const recent = history.filter((entry) => new Date(entry.date) >= oneWeekAgo);

  if (!recent.length) {
    return {
      total: 0,
      biodegradable: 0,
      recyclable: 0,
      hazardous: 0,
      summaryText: 'No scans yet this week.',
    };
  }

  const counts = { biodegradable: 0, recyclable: 0, hazardous: 0 };
  for (const entry of recent) {
    if (counts[entry.category] !== undefined) {
      counts[entry.category] += 1;
    }
  }

  const total = recent.length;
  const biodegradable = Math.round((counts.biodegradable / total) * 100);
  const recyclable = Math.round((counts.recyclable / total) * 100);
  const hazardous = Math.round((counts.hazardous / total) * 100);
  const summaryText = `This week: ${biodegradable}% biodegradable, ${recyclable}% recyclable, ${hazardous}% hazardous.`;
  return { total, biodegradable, recyclable, hazardous, summaryText };
}

function renderWeeklyReport() {
  const summary = getWeeklySummary();
  reportSummary.textContent = summary.total
    ? `${summary.biodegradable}% bio · ${summary.recyclable}% dry`
    : 'No scans yet';
}

function downloadWeeklyReport() {
  const summary = getWeeklySummary();
  const report = [
    'BioSort weekly segregation report',
    '',
    summary.summaryText,
    '',
    'A simple household habit snapshot built from your local scans.',
    'Tip: more biodegradable items in compost-friendly bins helps cut landfill waste.',
  ].join('\n');

  const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'biosort-weekly-report.txt';
  anchor.click();
  URL.revokeObjectURL(url);
}

function buildDecisionTree() {
  const list = document.createElement('ul');
  decisionTreeSteps.forEach((step) => {
    const item = document.createElement('li');
    item.textContent = step;
    list.appendChild(item);
  });

  decisionTree.innerHTML = '<p class="section-label">Quick check</p>';
  decisionTree.appendChild(list);
}

function getCompostTip(category, label) {
  if (category !== 'biodegradable') {
    return '';
  }

  const normalized = label.toLowerCase();
  const homeCompostWords = ['banana', 'peel', 'fruit', 'apple', 'orange', 'leaf', 'flower', 'grass', 'paper', 'cardboard', 'bread', 'tea', 'coffee', 'vegetable', 'food', 'egg', 'shell', 'wood'];
  const municipalWords = ['meat', 'fish', 'bone', 'dairy', 'cheese', 'oil', 'fat', 'cooked'];

  if (municipalWords.some((word) => normalized.includes(word))) {
    return 'Municipal wet-waste only.';
  }

  if (homeCompostWords.some((word) => normalized.includes(word))) {
    return 'Can go straight into a home compost bin.';
  }

  return 'Municipal wet-waste only.';
}

function renderResult(result) {
  lastResult = result;
  itemLabel.textContent = result.label;
  confidencePill.textContent = `${Math.round(result.confidence * 100)}% confident`;
  categoryBadge.textContent = result.categoryTitle;
  categoryBadge.className = `category-badge ${result.category}`;
  binRecommendation.innerHTML = `
    <span class="bin-swatch" style="background:${result.swatch}"></span>
    <strong>${result.binLabel}</strong>
  `;
  decompositionTimeline.innerHTML = `
    <div style="flex:1">
      <div class="timeline-bar"><span style="width:${result.timeline.width}"></span></div>
      <div class="timeline-labels">
        <span>Fast</span>
        <span>${result.timeline.label}</span>
        <span>Slow</span>
      </div>
    </div>
    <div style="min-width:120px; font-size:0.9rem; color:var(--ink)">${result.timeline.note}</div>
  `;
  reasonText.textContent = result.reason;
  const tip = getCompostTip(result.category, result.label);
  compostTip.textContent = tip;

  if (result.usedDecisionTree) {
    decisionTree.style.display = 'block';
    buildDecisionTree();
  } else {
    decisionTree.style.display = 'none';
  }
}

function getCategoryDetails(category) {
  return categoryMap[category] || categoryMap.recyclable;
}

function analyzeImage(imageElement) {
  if (!model) {
    showStatus("Couldn't load the model — check your internet connection");
    return;
  }

  showStatus('Analyzing image…');
  const imageTensor = tf.browser.fromPixels(imageElement);
  model.classify(imageTensor).then((predictions) => {
    const [topPrediction] = predictions;
    const label = topPrediction.className.split(',')[0].trim();
    const confidence = topPrediction.probability;

    const category = confidence >= 0.5 ? classifyFromLabel(label) : null;

    if (!category) {
      const fallback = getCategoryDetails('uncertain');
      renderResult({
        label,
        confidence,
        category: 'uncertain',
        categoryTitle: fallback.title,
        binLabel: fallback.bin,
        swatch: fallback.swatch,
        reason: fallback.reason,
        timeline: fallback.timeline,
        usedDecisionTree: true,
      });
      showStatus('The model was uncertain. Use the quick check to decide the category.');
      return;
    }

    const details = getCategoryDetails(category);
    renderResult({
      label,
      confidence,
      category,
      categoryTitle: details.title,
      binLabel: details.bin,
      swatch: details.swatch,
      reason: details.reason,
      timeline: details.timeline,
      usedDecisionTree: false,
    });
    updateStreak();
    logScan(category, label);
    showStatus('Analysis complete.');
  }).catch((error) => {
    console.error(error);
    showStatus('The image could not be analyzed. Please try another photo.');
  }).finally(() => {
    imageTensor.dispose();
  });
}

function speakResult() {
  const text = `${itemLabel.textContent}. Category: ${categoryBadge.textContent}. Bin: ${binRecommendation.textContent.trim()}. Why: ${reasonText.textContent}`;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice = voices.find((voice) => voice.lang.startsWith('en'));
  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);

  if (!preferredVoice) {
    voiceFallback.textContent = 'Voice output is available, but no English voice was found in this browser.';
  } else {
    voiceFallback.textContent = '';
  }
}

function stopSpeech() {
  window.speechSynthesis.cancel();
  voiceFallback.textContent = 'Speech stopped.';
}

async function handleImageSelection(event) {
  const [file] = event.target.files || [];
  if (!file) {
    return;
  }

  setPreviewImage(file);

  const reader = new FileReader();
  reader.onload = () => {
    const img = document.createElement('img');
    img.src = reader.result;
    img.onload = () => analyzeImage(img);
  };
  reader.readAsDataURL(file);
}

function applyTheme(theme) {
  document.body.classList.toggle('dark-mode', theme === 'dark');
  themeToggle.textContent = theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode';
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
  localStorage.setItem(themeStorageKey, theme);
}

function toggleTheme() {
  const nextTheme = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
  applyTheme(nextTheme);
}

imageInput.addEventListener('change', handleImageSelection);
speakButton.addEventListener('click', speakResult);
stopVoiceButton.addEventListener('click', stopSpeech);
saveCorrectionBtn.addEventListener('click', () => {
  if (!lastResult) {
    correctionMessage.textContent = 'Scan an item first so the correction can be saved.';
    return;
  }

  const selectedCategory = correctionSelect.value;
  saveCorrection(lastResult.label, selectedCategory);
  correctionMessage.textContent = `${lastResult.label} will now be treated as ${selectedCategory}.`;
  if (lastResult.category !== selectedCategory) {
    const details = getCategoryDetails(selectedCategory);
    renderResult({
      ...lastResult,
      category: selectedCategory,
      categoryTitle: details.title,
      binLabel: details.bin,
      swatch: details.swatch,
      reason: details.reason,
      timeline: details.timeline,
      usedDecisionTree: false,
    });
  }
});
downloadReportBtn.addEventListener('click', downloadWeeklyReport);
themeToggle.addEventListener('click', toggleTheme);

window.addEventListener('load', () => {
  buildDecisionTree();
  renderStreak();
  renderWeeklyReport();
  applyTheme(localStorage.getItem(themeStorageKey) || 'light');
  loadModel();
  if (!('speechSynthesis' in window)) {
    voiceFallback.textContent = 'Voice output is not available in this browser.';
  }
});
