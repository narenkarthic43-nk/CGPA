// Grade points lookup map matching specifications
const GRADE_POINTS = {
  'O': 10,
  'A+': 9,
  'A': 8,
  'B+': 7,
  'B': 6.5,
  'C+': 6,
  'C': 5,
  'U': 0
};

const DEFAULT_SYLLABUS = [
  { name: 'Physics', credits: 3 },
  { name: 'Physics Lab', credits: 1 },
  { name: 'Maths - II', credits: 4 },
  { name: 'CDS - I', credits: 1 },
  { name: 'C Programming', credits: 3 },
  { name: 'C Programming Lab', credits: 1 },
  { name: 'EPD', credits: 3 },
  { name: 'Professional English -II', credits: 3 },
  { name: 'Tamil & Technology', credits: 1 }
];

const SYLLABUS_PRESETS = {
  sem1: [
    { name: 'Algebra and Calculus', credits: 4 },
    { name: 'Engineering Graphics', credits: 3 },
    { name: 'Chemistry', credits: 3 },
    { name: 'Python Programming', credits: 3 },
    { name: 'Chemistry Lab', credits: 1 },
    { name: 'Python Programming Lab', credits: 1 },
    { name: 'Professional English - I', credits: 3 },
    { name: 'Heritage of Tamils', credits: 1 }
  ],
  sem2: DEFAULT_SYLLABUS,
  sem3: [
    { name: 'Probability & Random Processes', credits: 4 },
    { name: 'Electronic Devices & Circuits', credits: 3 },
    { name: 'Electric Circuit analysis', credits: 3 },
    { name: 'Analog Electronics', credits: 3 },
    { name: 'Signals & Systems', credits: 3 },
    { name: 'Electromagnetic Theory', credits: 3 },
    { name: 'Electronic Devices and circuits Lab', credits: 1 },
    { name: 'analog Electronics Lab', credits: 1 },
    { name: 'CDS  - II', credits: 1 }
  ]
};

let state = {
  semesters: [],
  previousSems: []
};

let currentConfirmAction = null;

// Helper to create initial default state
function getInitialDefaultState() {
  const sem1Courses = [];
  SYLLABUS_PRESETS.sem1.forEach((item, index) => {
    sem1Courses.push({
      id: `c-sem1-${index + 1}-${Math.floor(Math.random() * 1000)}`,
      name: item.name,
      grade: '',
      credits: item.credits
    });
  });

  return {
    semesters: [
      {
        id: `sem-${Date.now()}-1`,
        name: 'Semester I',
        preset: 'sem1',
        subjectCount: SYLLABUS_PRESETS.sem1.length,
        courses: sem1Courses
      }
    ],
    previousSems: []
  };
}

// Migrate legacy single-semester state to new multi-semester schema
function migrateState(savedState) {
  if (savedState && Array.isArray(savedState.semesters)) {
    const hasAnyGrades = savedState.semesters.some(sem => Array.isArray(sem.courses) && sem.courses.some(c => c.grade && c.grade !== ''));
    if (!hasAnyGrades && savedState.semesters.length > 1) {
      return getInitialDefaultState();
    }
    savedState.semesters.forEach((sem, index) => {
      if (!sem.preset) {
        if (sem.name === 'Semester 1' || sem.name === 'Semester I') {
          sem.preset = 'sem1';
          sem.name = 'Semester I';
        } else if (sem.name === 'Semester 2' || sem.name === 'Semester II') {
          sem.preset = 'sem2';
          sem.name = 'Semester II';
        } else if (sem.name === 'Semester 3' || sem.name === 'Semester III') {
          sem.preset = 'sem3';
          sem.name = 'Semester III';
        } else {
          sem.preset = 'custom';
        }
      }
    });
    if (!Array.isArray(savedState.previousSems)) {
      savedState.previousSems = [];
    }
    return savedState;
  }

  if (savedState && Array.isArray(savedState.courses)) {
    return {
      semesters: [
        {
          id: `sem-${Date.now()}-1`,
          name: 'Semester I',
          preset: 'sem1',
          subjectCount: savedState.subjectCount || savedState.courses.length,
          courses: savedState.courses
        }
      ],
      previousSems: []
    };
  }

  return getInitialDefaultState();
}

// Initialize the calculator
function init() {
  try {
    const saved = localStorage.getItem('cgpa_state') || localStorage.getItem('mec_cgpa_state');
    if (saved) {
      const parsed = JSON.parse(saved);
      state = migrateState(parsed);
    } else {
      state = getInitialDefaultState();
      saveState();
    }
  } catch (e) {
    console.error("Failed to load local storage state, using defaults", e);
    state = getInitialDefaultState();
  }

  setupEventListeners();
  renderPreviousSemsInputs();
  renderSemesters();
  hideResults();
}

// Create empty course schema helper
function createEmptyCourse(index) {
  return {
    id: `c-${Date.now()}-${index}-${Math.floor(Math.random() * 1000)}`,
    name: '',
    grade: '',
    credits: ''
  };
}

// Save state to local storage
function saveState() {
  try {
    localStorage.setItem('cgpa_state', JSON.stringify(state));
  } catch (e) {
    console.error("Failed to write to local storage", e);
  }
}

// Custom Modal Controls
function showConfirmModal(title, message, onConfirm) {
  const modal = document.getElementById('confirm-modal');
  const titleEl = document.getElementById('modal-title');
  const messageEl = document.getElementById('modal-message');

  if (modal && titleEl && messageEl) {
    titleEl.textContent = title;
    messageEl.textContent = message;
    modal.classList.remove('hidden');
    currentConfirmAction = onConfirm;
  }
}

function hideConfirmModal() {
  const modal = document.getElementById('confirm-modal');
  if (modal) {
    modal.classList.add('hidden');
  }
  currentConfirmAction = null;
  renderSemesters();
}

// Set up UI Event listeners
function setupEventListeners() {
  document.getElementById('calculate-btn').addEventListener('click', calculateCGPA);
  document.getElementById('reset-data-btn').addEventListener('click', resetAllData);
  document.getElementById('export-pdf-btn').addEventListener('click', downloadPDFDirectly);

  const calcPdfBtn = document.getElementById('calc-download-pdf-btn');
  if (calcPdfBtn) {
    calcPdfBtn.addEventListener('click', downloadPDFDirectly);
  }

  const headerPdfBtn = document.getElementById('header-download-pdf-btn');
  if (headerPdfBtn) {
    headerPdfBtn.addEventListener('click', downloadPDFDirectly);
  }

  const customizePdfBtn = document.getElementById('customize-pdf-btn');
  if (customizePdfBtn) {
    customizePdfBtn.addEventListener('click', openPdfModal);
  }

  const pdfCancelBtn = document.getElementById('pdf-cancel-btn');
  if (pdfCancelBtn) {
    pdfCancelBtn.addEventListener('click', closePdfModal);
  }

  const pdfPrintBtn = document.getElementById('pdf-print-btn');
  if (pdfPrintBtn) {
    pdfPrintBtn.addEventListener('click', () => generatePDFReport(false));
  }

  const pdfGenBtn = document.getElementById('pdf-generate-btn');
  if (pdfGenBtn) {
    pdfGenBtn.addEventListener('click', () => generatePDFReport(true));
  }

  const addSemBtn = document.getElementById('add-semester-btn');
  if (addSemBtn) {
    addSemBtn.addEventListener('click', addSemester);
  }

  const prevSemSelect = document.getElementById('prev-sem-count-select');
  if (prevSemSelect) {
    prevSemSelect.addEventListener('change', (e) => {
      const val = parseInt(e.target.value, 10);
      if (isNaN(val)) return;

      const currentLength = state.previousSems ? state.previousSems.length : 0;
      if (!state.previousSems) state.previousSems = [];

      if (val > currentLength) {
        for (let i = currentLength; i < val; i++) {
          state.previousSems.push('');
        }
      } else if (val < currentLength) {
        state.previousSems.splice(val);
      }

      saveState();
      renderPreviousSemsInputs();
      hideResults();
    });
  }

  // Quick SGPA calculate button inside the quick input card
  const quickCalcBtn = document.getElementById('quick-calc-sgpa-btn');
  if (quickCalcBtn) {
    quickCalcBtn.addEventListener('click', () => {
      let sum = 0;
      let count = 0;
      if (state.previousSems && Array.isArray(state.previousSems)) {
        state.previousSems.forEach(val => {
          const parsed = parseFloat(val);
          if (!isNaN(parsed) && parsed >= 0 && parsed <= 10) {
            sum += parsed;
            count++;
          }
        });
      }
      const result = count > 0 ? (sum / count) : 0;
      const resultBox = document.getElementById('quick-sgpa-result-box');
      const resultVal = document.getElementById('quick-sgpa-result-value');
      if (resultBox && resultVal) {
        resultVal.textContent = result.toFixed(2);
        resultBox.style.display = 'flex';
      }
    });
  }

  // Custom modal event listeners
  const cancelBtn = document.getElementById('modal-cancel-btn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', hideConfirmModal);
  }

  const confirmBtn = document.getElementById('modal-confirm-btn');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      if (typeof currentConfirmAction === 'function') {
        currentConfirmAction();
      }
      hideConfirmModal();
    });
  }
}

// Safely render inputs for past semesters SGPAs
function renderPreviousSemsInputs() {
  const container = document.getElementById('prev-sems-inputs-container');
  const countSelect = document.getElementById('prev-sem-count-select');
  if (!container || !countSelect) return;

  const count = state.previousSems ? state.previousSems.length : 0;
  countSelect.value = count;

  // Show or hide the calculate button row
  const actionRow = document.getElementById('quick-sgpa-action-row');
  const resultBox = document.getElementById('quick-sgpa-result-box');
  if (actionRow) {
    actionRow.style.display = count > 0 ? 'flex' : 'none';
  }
  if (resultBox) {
    resultBox.style.display = 'none'; // hide result on re-render
  }

  container.replaceChildren();

  const romanMap = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

  for (let i = 0; i < count; i++) {
    const wrapper = document.createElement('div');
    wrapper.style.display = 'flex';
    wrapper.style.flexDirection = 'column';
    wrapper.style.gap = '0.25rem';

    const label = document.createElement('label');
    label.style.fontSize = '0.75rem';
    label.style.color = 'var(--text-secondary)';
    label.style.fontWeight = '600';
    label.textContent = `Sem ${romanMap[i] || (i + 1)} CGPA:`;

    const input = document.createElement('input');
    input.type = 'number';
    input.step = '0.01';
    input.min = '0';
    input.max = '10';
    input.className = 'input-text';
    input.placeholder = 'e.g. 8.50';
    input.value = state.previousSems[i] || '';
    input.style.padding = '0.4rem 0.5rem';
    input.style.fontSize = '0.9rem';

    input.addEventListener('change', (e) => {
      let val = parseFloat(e.target.value);
      if (isNaN(val) || val < 0) {
        val = '';
      } else if (val > 10) {
        val = 10;
        e.target.value = 10;
      }
      state.previousSems[i] = val === '' ? '' : val.toFixed(2);
      saveState();
      hideResults();
    });

    input.addEventListener('input', (e) => {
      let val = parseFloat(e.target.value);
      if (!isNaN(val) && val >= 0 && val <= 10) {
        state.previousSems[i] = val.toString();
        saveState();
      } else if (e.target.value === '') {
        state.previousSems[i] = '';
        saveState();
      }
    });

    wrapper.appendChild(label);
    wrapper.appendChild(input);
    container.appendChild(wrapper);
  }
}

// Add a new semester
function addSemester() {
  const nextNum = state.semesters.length + 1;
  const romanMap = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const romanName = nextNum <= 8 ? romanMap[nextNum - 1] : nextNum.toString();
  const presetKey = nextNum <= 8 ? `sem${nextNum}` : 'custom';

  const newSem = {
    id: `sem-${Date.now()}-${nextNum}`,
    name: `Semester ${romanName}`,
    preset: presetKey,
    subjectCount: 8,
    courses: []
  };

  let syllabus = SYLLABUS_PRESETS[presetKey] || [];
  if (syllabus.length > 0) {
    newSem.subjectCount = syllabus.length;
    syllabus.forEach((item, index) => {
      newSem.courses.push({
        id: `c-${newSem.id}-${index + 1}-${Math.floor(Math.random() * 1000)}`,
        name: item.name,
        grade: '',
        credits: item.credits
      });
    });
  } else {
    newSem.subjectCount = 6;
    for (let i = 0; i < 6; i++) {
      newSem.courses.push(createEmptyCourse(i + 1));
    }
  }

  state.semesters.push(newSem);
  saveState();
  renderSemesters();
  hideResults();
}

// Remove a semester
function removeSemester(id) {
  state.semesters = state.semesters.filter(sem => sem.id !== id);
  saveState();
  renderSemesters();
  hideResults();
}

// Load syllabus preset into a semester
function loadSyllabusPreset(semesterId, presetType) {
  const semester = state.semesters.find(sem => sem.id === semesterId);
  if (!semester) return;

  semester.preset = presetType;

  const romanMap = {
    sem1: 'Semester I',
    sem2: 'Semester II',
    sem3: 'Semester III',
    sem4: 'Semester IV',
    sem5: 'Semester V',
    sem6: 'Semester VI',
    sem7: 'Semester VII',
    sem8: 'Semester VIII',
  };
  semester.name = romanMap[presetType] || 'Custom Semester';

  let syllabus = [];
  if (presetType === 'sem1') {
    syllabus = SYLLABUS_PRESETS.sem1;
  } else if (presetType === 'sem2') {
    syllabus = SYLLABUS_PRESETS.sem2;
  } else if (presetType === 'sem3') {
    syllabus = SYLLABUS_PRESETS.sem3;
  }

  semester.courses = [];
  if (presetType === 'custom' || syllabus.length === 0) {
    semester.subjectCount = 6;
    for (let i = 0; i < 6; i++) {
      semester.courses.push(createEmptyCourse(i + 1));
    }
  } else {
    semester.subjectCount = syllabus.length;
    syllabus.forEach((item, index) => {
      semester.courses.push({
        id: `c-${semesterId}-${index + 1}-${Math.floor(Math.random() * 1000)}`,
        name: item.name,
        grade: '',
        credits: item.credits
      });
    });
  }

  saveState();
  renderSemesters();
  hideResults();
}

// Handle subject count change for a specific semester
function handleSubjectCountChange(semesterId, val) {
  const semester = state.semesters.find(sem => sem.id === semesterId);
  if (!semester) return;

  if (isNaN(val) || val < 1) return;
  if (val > 25) val = 25; // safety cap

  if (val === semester.subjectCount) return;

  const currentLength = semester.courses.length;
  const diff = val - currentLength;

  if (diff > 0) {
    for (let i = 0; i < diff; i++) {
      semester.courses.push(createEmptyCourse(currentLength + i + 1));
    }
  } else if (diff < 0) {
    semester.courses.splice(val);
  }

  semester.subjectCount = val;
  saveState();
  renderSemesters();
  hideResults();
}

// Calculate individual semester GPA details
function calculateSemesterGPA(semester) {
  let totalPoints = 0;
  let totalCredits = 0;
  let hasGrades = false;

  semester.courses.forEach(course => {
    if (course.grade !== '' && course.credits !== '') {
      const gp = GRADE_POINTS[course.grade] || 0;
      const cred = parseFloat(course.credits) || 0;
      totalPoints += gp * cred;
      totalCredits += cred;
      hasGrades = true;
    }
  });

  if (!hasGrades || totalCredits === 0) {
    return { gpa: 0, credits: 0, hasGrades: false };
  }
  return {
    gpa: totalPoints / totalCredits,
    credits: totalCredits,
    hasGrades: true
  };
}

// Dynamic badge real-time updater across all semesters
function updateHeaderBadges() {
  state.semesters.forEach((sem, semIndex) => {
    const card = document.getElementById(`sem-card-${sem.id}`);
    if (!card) return;

    const gpaBadge = card.querySelector('.sem-stat-gpa');
    const creditsBadge = card.querySelector('.sem-stat-credits');

    const semGpaInfo = calculateSemesterGPA(sem);

    if (gpaBadge) {
      gpaBadge.textContent = semGpaInfo.hasGrades ? `CGPA: ${semGpaInfo.gpa.toFixed(2)}` : 'CGPA: --';
    }

    let semTotalCredits = 0;
    sem.courses.forEach(c => {
      if (c.credits !== '') semTotalCredits += parseFloat(c.credits);
    });
    if (creditsBadge) {
      creditsBadge.textContent = `${semTotalCredits} Credits`;
    }
  });

  // Live update the SGPA gauge — runs on every grade/credit change
  let liveSgpaSum = 0;
  let liveSgpaCount = 0;

  state.semesters.forEach(sem => {
    const info = calculateSemesterGPA(sem);
    if (info.hasGrades) {
      liveSgpaSum += info.gpa;
      liveSgpaCount++;
    }
  });

  if (state.previousSems && Array.isArray(state.previousSems)) {
    state.previousSems.forEach(val => {
      const parsed = parseFloat(val);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 10) {
        liveSgpaSum += parsed;
        liveSgpaCount++;
      }
    });
  }

  const liveSgpa = liveSgpaCount > 0 ? (liveSgpaSum / liveSgpaCount) : 0;

  const sgpaValEl = document.getElementById('sgpa-display-value');
  if (sgpaValEl) sgpaValEl.textContent = liveSgpa > 0 ? liveSgpa.toFixed(2) : '--';

  const sgpaGauge = document.getElementById('sgpa-gauge-fill');
  if (sgpaGauge) {
    const circumference = 2 * Math.PI * 40;
    const sgpaOffset = circumference - (Math.min(liveSgpa / 10, 1) * circumference);
    sgpaGauge.style.strokeDasharray = `${circumference}`;
    sgpaGauge.style.strokeDashoffset = `${sgpaOffset}`;
    if (liveSgpa >= 8.0) sgpaGauge.style.stroke = 'var(--accent-secondary)';
    else if (liveSgpa >= 6.5) sgpaGauge.style.stroke = 'var(--accent-primary)';
    else if (liveSgpa >= 5.0) sgpaGauge.style.stroke = 'var(--accent-warning)';
    else sgpaGauge.style.stroke = 'var(--accent-danger)';
  }
}

// Safely render semesters and courses tables
function renderSemesters() {
  const container = document.getElementById('semesters-container');
  if (!container) return;

  container.replaceChildren();

  state.semesters.forEach((semester, semIndex) => {
    const card = document.createElement('div');
    card.className = 'card semester-card';
    card.id = `sem-card-${semester.id}`;

    // 1. Semester Header
    const header = document.createElement('div');
    header.className = 'semester-header';

    // Title group with select dropdown
    const titleGroup = document.createElement('div');
    titleGroup.className = 'semester-title-group';

    const semSelect = document.createElement('select');
    semSelect.className = 'semester-title-select';

    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Select Semester';
    defaultOpt.disabled = true;
    if (!semester.preset) defaultOpt.selected = true;
    semSelect.appendChild(defaultOpt);

    const optionsMap = [
      { value: 'sem1', text: 'Semester I' },
      { value: 'sem2', text: 'Semester II' },
      { value: 'sem3', text: 'Semester III' },
      { value: 'sem4', text: 'Semester IV' },
      { value: 'sem5', text: 'Semester V' },
      { value: 'sem6', text: 'Semester VI' },
      { value: 'sem7', text: 'Semester VII' },
      { value: 'sem8', text: 'Semester VIII' },

    ];

    optionsMap.forEach(opt => {
      const el = document.createElement('option');
      el.value = opt.value;
      el.textContent = opt.text;
      if (semester.preset === opt.value) {
        el.selected = true;
      }
      semSelect.appendChild(el);
    });

    semSelect.addEventListener('change', (e) => {
      const val = e.target.value;
      const opt = optionsMap.find(o => o.value === val);
      if (opt) {
        const hasGrades = semester.courses.some(c => c.grade && c.grade !== '');

        const loadSyllabus = () => {
          loadSyllabusPreset(semester.id, val);
        };

        if (hasGrades) {
          showConfirmModal(
            'Select the Semester',
            `Load the preset subjects and credits for ${opt.text}? This will replace your entered grades in this card.`,
            () => {
              loadSyllabus();
            }
          );
        } else {
          loadSyllabus();
        }
      }
    });

    titleGroup.appendChild(semSelect);

    // Stats
    const statsContainer = document.createElement('div');
    statsContainer.className = 'semester-stats';

    const semGpaInfo = calculateSemesterGPA(semester);

    const gpaBadge = document.createElement('span');
    gpaBadge.className = 'sem-stat-badge sem-stat-gpa';
    gpaBadge.textContent = semGpaInfo.hasGrades ? `CGPA: ${semGpaInfo.gpa.toFixed(2)}` : 'CGPA: --';
    statsContainer.appendChild(gpaBadge);



    // Compute total semester credits
    let semTotalCredits = 0;
    semester.courses.forEach(c => {
      if (c.credits !== '') semTotalCredits += parseFloat(c.credits);
    });

    const creditsBadge = document.createElement('span');
    creditsBadge.className = 'sem-stat-badge sem-stat-credits';
    creditsBadge.textContent = `${semTotalCredits} Credits`;
    statsContainer.appendChild(creditsBadge);

    titleGroup.appendChild(statsContainer);
    header.appendChild(titleGroup);

    // Controls Group
    const controls = document.createElement('div');
    controls.className = 'semester-controls';

    // Subject count select wrapper
    const countWrapper = document.createElement('div');
    countWrapper.className = 'semester-select-wrapper';

    const countLabel = document.createElement('label');
    countLabel.textContent = 'Subjects:';
    countWrapper.appendChild(countLabel);

    const countSelect = document.createElement('select');
    countSelect.className = 'input-select semester-control-select';
    for (let i = 1; i <= 15; i++) {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = i;
      if (semester.subjectCount === i) opt.selected = true;
      countSelect.appendChild(opt);
    }
    countSelect.addEventListener('change', (e) => handleSubjectCountChange(semester.id, parseInt(e.target.value, 10)));
    countWrapper.appendChild(countSelect);
    controls.appendChild(countWrapper);

    // Delete Button (only if > 1 semester)
    if (state.semesters.length > 1) {
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn-delete-sem';
      deleteBtn.title = `Delete ${semester.name}`;

      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');

      const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      polyline.setAttribute('points', '3 6 5 6 21 6');
      svg.appendChild(polyline);

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2');
      svg.appendChild(path);

      const line1 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line1.setAttribute('x1', '10');
      line1.setAttribute('y1', '11');
      line1.setAttribute('x2', '10');
      line1.setAttribute('y2', '17');
      svg.appendChild(line1);

      const line2 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line2.setAttribute('x1', '14');
      line2.setAttribute('y1', '11');
      line2.setAttribute('x2', '14');
      line2.setAttribute('y2', '17');
      svg.appendChild(line2);

      deleteBtn.appendChild(svg);

      deleteBtn.addEventListener('click', () => {
        showConfirmModal(
          'Delete Semester',
          `Are you sure you want to delete ${semester.name}? This will remove all its courses.`,
          () => {
            removeSemester(semester.id);
          }
        );
      });
      controls.appendChild(deleteBtn);
    }

    header.appendChild(controls);
    card.appendChild(header);

    // 2. Courses Table
    const tableContainer = document.createElement('div');
    tableContainer.className = 'courses-table-container';

    const table = document.createElement('table');
    table.className = 'courses-table';

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');

    const thName = document.createElement('th');
    thName.style.width = '50%';
    thName.textContent = 'Subject';
    headerRow.appendChild(thName);

    const thGrade = document.createElement('th');
    thGrade.style.width = '25%';
    thGrade.textContent = 'Grade';
    headerRow.appendChild(thGrade);

    const thCredits = document.createElement('th');
    thCredits.style.width = '25%';
    thCredits.textContent = 'Credit';
    headerRow.appendChild(thCredits);

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');

    semester.courses.forEach((course, index) => {
      const row = document.createElement('tr');
      row.className = 'course-row';
      row.id = `row-${course.id}`;

      // Name td
      const tdName = document.createElement('td');

      const allPresets = [...SYLLABUS_PRESETS.sem1, ...SYLLABUS_PRESETS.sem2, ...SYLLABUS_PRESETS.sem3];
      const isPreset = allPresets.some(p => p.name === course.name);

      if (course.name && isPreset) {
        const select = document.createElement('select');
        select.className = 'input-select subject-name-select';

        const placeholderName = document.createElement('option');
        placeholderName.value = '';
        placeholderName.textContent = 'Select Subject';
        placeholderName.disabled = true;
        if (!course.name) placeholderName.selected = true;
        select.appendChild(placeholderName);

        let currentPresetList = SYLLABUS_PRESETS.sem1;
        if (semester.preset === 'sem2') {
          currentPresetList = SYLLABUS_PRESETS.sem2;
        } else if (semester.preset === 'sem3') {
          currentPresetList = SYLLABUS_PRESETS.sem3;
        }

        currentPresetList.forEach(item => {
          const opt = document.createElement('option');
          opt.value = item.name;
          opt.textContent = item.name;
          if (course.name === item.name) opt.selected = true;
          select.appendChild(opt);
        });

        const customOpt = document.createElement('option');
        customOpt.value = 'CUSTOM';
        customOpt.textContent = 'Custom Subject...';
        select.appendChild(customOpt);

        select.addEventListener('change', (e) => {
          const val = e.target.value;
          if (val === 'CUSTOM') {
            const nameInput = document.createElement('input');
            nameInput.type = 'text';
            nameInput.className = 'input-text subject-name-input';
            nameInput.placeholder = `Subject ${index + 1}`;
            nameInput.value = '';

            nameInput.addEventListener('change', (elInput) => {
              course.name = elInput.target.value.trim();
              saveState();
              hideResults();
              renderSemesters();
            });

            nameInput.addEventListener('input', (elInput) => {
              course.name = elInput.target.value.trim();
              saveState();
            });

            tdName.replaceChildren(nameInput);
            nameInput.focus();
          } else {
            course.name = val;
            const syllabusItem = currentPresetList.find(item => item.name === val);
            if (syllabusItem) {
              course.credits = syllabusItem.credits;
              const creditsSelect = row.querySelector('.credits-select');
              if (creditsSelect) {
                creditsSelect.value = syllabusItem.credits;
              }
            }
            saveState();
            hideResults();
            renderSemesters();
          }
          row.classList.remove('invalid-row');
        });
        tdName.appendChild(select);
      } else {
        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'input-text subject-name-input';
        nameInput.value = course.name;
        nameInput.placeholder = `Subject ${index + 1}`;

        nameInput.addEventListener('change', (e) => {
          course.name = e.target.value.trim();
          row.classList.remove('invalid-row');
          saveState();
          hideResults();
        });

        nameInput.addEventListener('input', (e) => {
          course.name = e.target.value.trim();
          saveState();
        });

        tdName.appendChild(nameInput);
      }

      row.appendChild(tdName);

      // Grade td
      const tdGrade = document.createElement('td');
      const gradeSelect = document.createElement('select');
      gradeSelect.className = 'input-select';

      const placeholderGrade = document.createElement('option');
      placeholderGrade.value = '';
      placeholderGrade.textContent = 'Grade';
      placeholderGrade.disabled = true;
      if (!course.grade) placeholderGrade.selected = true;
      gradeSelect.appendChild(placeholderGrade);

      Object.keys(GRADE_POINTS).forEach(g => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.textContent = `${g} (${GRADE_POINTS[g]})`;
        if (course.grade === g) opt.selected = true;
        gradeSelect.appendChild(opt);
      });

      gradeSelect.addEventListener('change', (e) => {
        course.grade = e.target.value;
        row.classList.remove('invalid-row');
        saveState();
        hideResults();
        updateHeaderBadges();
      });
      tdGrade.appendChild(gradeSelect);
      row.appendChild(tdGrade);

      // Credits td
      const tdCredits = document.createElement('td');
      const creditsSelect = document.createElement('select');
      creditsSelect.className = 'input-select credits-select';

      const placeholderCredits = document.createElement('option');
      placeholderCredits.value = '';
      placeholderCredits.textContent = 'Credits';
      placeholderCredits.disabled = true;
      if (course.credits === '') placeholderCredits.selected = true;
      creditsSelect.appendChild(placeholderCredits);

      [0, 1, 2, 3, 4].forEach(val => {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        if (course.credits === val) opt.selected = true;
        creditsSelect.appendChild(opt);
      });

      creditsSelect.addEventListener('change', (e) => {
        const parsedVal = parseInt(e.target.value, 10);
        course.credits = isNaN(parsedVal) ? '' : parsedVal;
        row.classList.remove('invalid-row');
        saveState();
        hideResults();
        updateHeaderBadges();
      });
      tdCredits.appendChild(creditsSelect);
      row.appendChild(tdCredits);

      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    tableContainer.appendChild(table);
    card.appendChild(tableContainer);

    container.appendChild(card);
  });
}

// Hide the results dashboard cards
function hideResults() {
  const resultsCard = document.getElementById('results-card');
  if (resultsCard) {
    resultsCard.classList.remove('show-results');
  }

  const warning = document.getElementById('validation-warning');
  if (warning) {
    warning.classList.add('hidden');
  }
}

// Perform overall CGPA calculation
function calculateCGPA() {
  let hasIncompleteActive = false;
  let activeSemestersCount = 0;

  // Find semesters that have at least one grade selected
  const activeSemesters = state.semesters.filter(semester => {
    return semester.courses.some(course => course.grade && course.grade !== '');
  });

  // Validate only active semesters
  activeSemesters.forEach(semester => {
    semester.courses.forEach(course => {
      const row = document.getElementById(`row-${course.id}`);
      if (course.name === '' || course.grade === '' || course.credits === '') {
        hasIncompleteActive = true;
        if (row) {
          row.classList.add('invalid-row');
        }
      } else {
        if (row) {
          row.classList.remove('invalid-row');
        }
      }
    });
  });

  // Clear invalid highlights from inactive semesters
  state.semesters.forEach(semester => {
    if (!activeSemesters.includes(semester)) {
      semester.courses.forEach(course => {
        const row = document.getElementById(`row-${course.id}`);
        if (row) {
          row.classList.remove('invalid-row');
        }
      });
    }
  });

  const warning = document.getElementById('validation-warning');
  const hasGradesOnCards = activeSemesters.length > 0;
  const hasQuickInputs = state.previousSems && state.previousSems.some(val => !isNaN(parseFloat(val)));

  if (!hasGradesOnCards && !hasQuickInputs) {
    if (warning) {
      const warningText = document.getElementById('warning-text');
      warningText.textContent = "Please enter grades in at least one card or quick input box to calculate.";
      warning.classList.remove('hidden');
    }
    hideResults();
    return;
  }

  if (hasIncompleteActive) {
    if (warning) {
      const warningText = document.getElementById('warning-text');
      warningText.textContent = "Please enter subjects, grades, and credit points for all courses in active semesters.";
      warning.classList.remove('hidden');
    }
    hideResults();
    return;
  }

  if (warning) {
    warning.classList.add('hidden');
  }

  let totalQualityPoints = 0;
  let totalCredits = 0;

  // 1. Add quality points and credits from active card courses
  activeSemesters.forEach(semester => {
    semester.courses.forEach(course => {
      if (course.grade !== '' && course.credits !== '') {
        const gp = GRADE_POINTS[course.grade] || 0;
        const cred = parseFloat(course.credits) || 0;
        totalQualityPoints += gp * cred;
        totalCredits += cred;
      }
    });
  });

  // CGPA calculation excludes quick input previous semesters; only active semesters are considered.

  const cgpa = totalCredits > 0 ? (totalQualityPoints / totalCredits) : 0;

  document.getElementById('cgpa-display-value').textContent = cgpa.toFixed(2);
  document.getElementById('total-credits-display').textContent = totalCredits.toString();
  document.getElementById('percentage-display').textContent = cgpa > 0 ? (cgpa * 10).toFixed(2) + '%' : '0.00%';

  // Populate SGPA breakdown in the results card
  const breakdownContainer = document.getElementById('sgpa-breakdown-container');
  if (breakdownContainer) {
    breakdownContainer.replaceChildren();

    // Render Quick Inputs first
    if (state.previousSems && Array.isArray(state.previousSems)) {
      state.previousSems.forEach((val, index) => {
        const parsedVal = parseFloat(val);
        if (!isNaN(parsedVal)) {
          const item = document.createElement('div');
          item.style.display = 'flex';
          item.style.justify = 'space-between';
          item.style.alignItems = 'center';

          const label = document.createElement('span');
          label.style.color = 'var(--text-muted)';
          label.style.fontSize = '0.85rem';
          label.style.fontWeight = '500';

          const romanMap = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
          const romanName = index < 8 ? romanMap[index] : (index + 1).toString();
          label.textContent = `Semester ${romanName} CGPA:`;

          const valEl = document.createElement('span');
          valEl.style.fontFamily = 'var(--font-heading)';
          valEl.style.fontSize = '1.05rem';
          valEl.style.fontWeight = '700';
          valEl.style.color = '#ffffff';
          valEl.textContent = parsedVal.toFixed(2);

          item.appendChild(label);
          item.appendChild(valEl);
          breakdownContainer.appendChild(item);
        }
      });
    }

    // Render Active Card SGPAs
    activeSemesters.forEach(semester => {
      const semGpaInfo = calculateSemesterGPA(semester);
      if (semGpaInfo.hasGrades) {
        const item = document.createElement('div');
        item.style.display = 'flex';
        item.style.justify = 'space-between';
        item.style.alignItems = 'center';

        const label = document.createElement('span');
        label.style.color = 'var(--text-muted)';
        label.style.fontSize = '0.85rem';
        label.style.fontWeight = '500';
        label.textContent = `${semester.name} CGPA:`;

        const val = document.createElement('span');
        val.style.fontFamily = 'var(--font-heading)';
        val.style.fontSize = '1.05rem';
        val.style.fontWeight = '700';
        val.style.color = '#ffffff';
        val.textContent = semGpaInfo.gpa.toFixed(2);

        item.appendChild(label);
        item.appendChild(val);
        breakdownContainer.appendChild(item);
      }
    });
  }

  const classEl = document.getElementById('cgpa-classification');
  let classification = "-";
  if (cgpa > 0) {
    if (cgpa >= 9.0) classification = "Outstanding (O)";
    else if (cgpa >= 8.0) classification = "First Class with Distinction";
    else if (cgpa >= 6.5) classification = "First Class";
    else if (cgpa >= 5.0) classification = "Second Class";
    else classification = "Fail / Re-appear";
  }
  classEl.textContent = classification;

  const fillCircle = document.getElementById('cgpa-gauge-fill');
  if (fillCircle) {
    const circumference = 2 * Math.PI * 40;
    const percentage = Math.min(Math.max(cgpa / 10, 0), 1);
    const offset = circumference - (percentage * circumference);

    fillCircle.style.strokeDasharray = `${circumference}`;
    fillCircle.style.strokeDashoffset = `${offset}`;

    if (cgpa >= 8.0) {
      fillCircle.style.stroke = "var(--accent-secondary)";
    } else if (cgpa >= 6.5) {
      fillCircle.style.stroke = "var(--accent-primary)";
    } else if (cgpa >= 5.0) {
      fillCircle.style.stroke = "var(--accent-warning)";
    } else {
      fillCircle.style.stroke = "var(--accent-danger)";
    }
  }

  // Compute and display overall SGPA (average of all semester SGPAs)
  let totalSgpaSum = 0;
  let totalSgpaCount = 0;

  activeSemesters.forEach(semester => {
    const info = calculateSemesterGPA(semester);
    if (info.hasGrades) {
      totalSgpaSum += info.gpa;
      totalSgpaCount++;
    }
  });

  if (state.previousSems && Array.isArray(state.previousSems)) {
    state.previousSems.forEach(val => {
      const parsed = parseFloat(val);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 10) {
        totalSgpaSum += parsed;
        totalSgpaCount++;
      }
    });
  }

  const overallSgpa = totalSgpaCount > 0 ? (totalSgpaSum / totalSgpaCount) : 0;

  const sgpaValEl = document.getElementById('sgpa-display-value');
  if (sgpaValEl) sgpaValEl.textContent = overallSgpa.toFixed(2);

  const sgpaGauge = document.getElementById('sgpa-gauge-fill');
  if (sgpaGauge) {
    const circumference = 2 * Math.PI * 40;
    const sgpaOffset = circumference - (Math.min(overallSgpa / 10, 1) * circumference);
    sgpaGauge.style.strokeDasharray = `${circumference}`;
    sgpaGauge.style.strokeDashoffset = `${sgpaOffset}`;

    if (overallSgpa >= 8.0) {
      sgpaGauge.style.stroke = "var(--accent-secondary)";
    } else if (overallSgpa >= 6.5) {
      sgpaGauge.style.stroke = "var(--accent-primary)";
    } else if (overallSgpa >= 5.0) {
      sgpaGauge.style.stroke = "var(--accent-warning)";
    } else {
      sgpaGauge.style.stroke = "var(--accent-danger)";
    }
  }

  const resultsCard = document.getElementById('results-card');
  if (resultsCard) {
    resultsCard.classList.add('show-results');
    resultsCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  renderSemesters();
}

// Reset calculations and subject rows
function resetAllData() {
  showConfirmModal(
    'Clear All Entries',
    'Are you sure you want to clear all semesters? This will delete all grade and credit selections.',
    () => {
      state = getInitialDefaultState();
      saveState();
      renderPreviousSemsInputs();
      renderSemesters();
      hideResults();
    }
  );
}

// PDF Export Modal & Report Generator
function downloadPDFDirectly() {
  generatePDFReport(true);
}

function openPdfModal() {
  const dateInput = document.getElementById('pdf-report-date');
  if (dateInput && !dateInput.value) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
  }

  const pdfModal = document.getElementById('pdf-modal');
  if (pdfModal) {
    pdfModal.classList.remove('hidden');
  }
}

function closePdfModal() {
  const pdfModal = document.getElementById('pdf-modal');
  if (pdfModal) {
    pdfModal.classList.add('hidden');
  }
}

function buildPdfTemplate(details) {
  const container = document.getElementById('pdf-report-template');
  if (!container) return;

  container.replaceChildren();

  // 1. Header Banner
  const headerBanner = document.createElement('div');
  headerBanner.className = 'pdf-header-banner';

  const headerTitle = document.createElement('div');
  headerTitle.className = 'pdf-header-title';

  const h2 = document.createElement('h2');
  h2.textContent = 'ACADEMIC TRANSCRIPT';
  headerTitle.appendChild(h2);

  const subP = document.createElement('p');
  subP.textContent = 'Cumulative & Semester Grade Point Average Official Report';
  headerTitle.appendChild(subP);

  headerBanner.appendChild(headerTitle);

  const headerBadge = document.createElement('div');
  headerBadge.className = 'pdf-header-badge';

  const tagSpan = document.createElement('span');
  tagSpan.className = 'pdf-badge-tag';
  tagSpan.textContent = 'Official Grade Sheet';
  headerBadge.appendChild(tagSpan);

  headerBanner.appendChild(headerBadge);
  container.appendChild(headerBanner);

  // 2. Student Info Grid
  const studentGrid = document.createElement('div');
  studentGrid.className = 'pdf-student-grid';

  const infoFields = [
    { label: 'Student Name', value: details.name || 'Student / General' },
    { label: 'Register / Roll No', value: details.regNo || 'N/A' },
    { label: 'Department / Branch', value: details.department || 'N/A' },
    { label: 'Report Date', value: details.date || new Date().toLocaleDateString() }
  ];

  infoFields.forEach(field => {
    const item = document.createElement('div');
    item.className = 'pdf-info-item';

    const lbl = document.createElement('span');
    lbl.className = 'pdf-info-label';
    lbl.textContent = field.label;

    const val = document.createElement('span');
    val.className = 'pdf-info-val';
    val.textContent = field.value;

    item.appendChild(lbl);
    item.appendChild(val);
    studentGrid.appendChild(item);
  });

  container.appendChild(studentGrid);

  // 1. Gather all per-semester SGPAs and overall stats
  const semesterSummaries = [];
  let totalQualityPoints = 0;
  let totalCredits = 0;
  let totalSgpaSum = 0;
  let totalSgpaCount = 0;

  const romanMap = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

  // Add Quick Input previous semesters if available
  if (state.previousSems && Array.isArray(state.previousSems)) {
    state.previousSems.forEach((val, idx) => {
      const parsedVal = parseFloat(val);
      if (!isNaN(parsedVal) && parsedVal >= 0 && parsedVal <= 10) {
        const romanName = idx < 8 ? romanMap[idx] : (idx + 1).toString();
        semesterSummaries.push({
          name: `Semester ${romanName}`,
          sgpa: parsedVal,
          credits: '--',
          type: 'Quick Input'
        });
        totalSgpaSum += parsedVal;
        totalSgpaCount++;
      }
    });
  }

  // Active card semesters validation & calculations
  const activeSemesters = state.semesters.filter(semester => {
    return semester.courses.some(course => course.grade && course.grade !== '');
  });

  state.semesters.forEach(semester => {
    const semGpaInfo = calculateSemesterGPA(semester);
    if (semGpaInfo.hasGrades) {
      semesterSummaries.push({
        name: semester.name,
        sgpa: semGpaInfo.gpa,
        credits: semGpaInfo.credits,
        type: 'Course Grade Entry'
      });
      totalSgpaSum += semGpaInfo.gpa;
      totalSgpaCount++;
    }
  });

  activeSemesters.forEach(semester => {
    semester.courses.forEach(course => {
      if (course.grade !== '' && course.credits !== '') {
        const gp = GRADE_POINTS[course.grade] || 0;
        const cred = parseFloat(course.credits) || 0;
        totalQualityPoints += gp * cred;
        totalCredits += cred;
      }
    });
  });

  const cardCgpa = totalCredits > 0 ? (totalQualityPoints / totalCredits) : 0;
  const overallSgpa = totalSgpaCount > 0 ? (totalSgpaSum / totalSgpaCount) : cardCgpa;
  const displayCgpa = overallSgpa > 0 ? overallSgpa : cardCgpa;
  const percentage = displayCgpa > 0 ? (displayCgpa * 10).toFixed(2) + '%' : '0.00%';

  let classification = "-";
  if (displayCgpa > 0) {
    if (displayCgpa >= 9.0) classification = "Outstanding (O)";
    else if (displayCgpa >= 8.0) classification = "First Class with Distinction";
    else if (displayCgpa >= 6.5) classification = "First Class";
    else if (displayCgpa >= 5.0) classification = "Second Class";
    else classification = "Fail / Re-appear";
  }

  // 3. TOP SECTION: Per Semester SGPA Summary Table
  if (semesterSummaries.length > 0) {
    const perSemSec = document.createElement('div');
    perSemSec.className = 'pdf-sem-section';
    perSemSec.style.marginBottom = '12px';

    const perSemHeader = document.createElement('div');
    perSemHeader.className = 'pdf-sem-header';
    perSemHeader.style.borderBottomColor = '#10b981';

    const perSemTitle = document.createElement('h3');
    perSemTitle.className = 'pdf-sem-title';
    perSemTitle.textContent = 'Per-Semester SGPA Breakdown';
    perSemHeader.appendChild(perSemTitle);

    const semCountBadge = document.createElement('span');
    semCountBadge.className = 'pdf-sem-gpa';
    semCountBadge.textContent = `${semesterSummaries.length} Semesters Recorded`;
    perSemHeader.appendChild(semCountBadge);

    perSemSec.appendChild(perSemHeader);

    const table = document.createElement('table');
    table.className = 'pdf-table';

    const thead = document.createElement('thead');
    const trHead = document.createElement('tr');
    ['Semester', 'Input Type', 'Total Credits', 'SGPA', 'Percentage (%)'].forEach((txt, i) => {
      const th = document.createElement('th');
      th.textContent = txt;
      if (i >= 3) th.style.textAlign = 'right';
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    semesterSummaries.forEach(item => {
      const tr = document.createElement('tr');

      const tdSem = document.createElement('td');
      tdSem.textContent = item.name;
      tdSem.style.fontWeight = '600';
      tr.appendChild(tdSem);

      const tdType = document.createElement('td');
      tdType.textContent = item.type;
      tdType.style.color = '#6b7280';
      tr.appendChild(tdType);

      const tdCred = document.createElement('td');
      tdCred.textContent = item.credits !== '--' ? `${item.credits} Credits` : '--';
      tr.appendChild(tdCred);

      const tdSgpa = document.createElement('td');
      tdSgpa.textContent = item.sgpa.toFixed(2);
      tdSgpa.style.fontWeight = '700';
      tdSgpa.style.color = '#047857';
      tdSgpa.style.textAlign = 'right';
      tr.appendChild(tdSgpa);

      const tdPct = document.createElement('td');
      const pctVal = (item.sgpa * 10).toFixed(2) + '%';
      tdPct.textContent = pctVal;
      tdPct.style.fontWeight = '700';
      tdPct.style.color = '#0d9488';
      tdPct.style.textAlign = 'right';
      tr.appendChild(tdPct);

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    perSemSec.appendChild(table);
    container.appendChild(perSemSec);
  }

  // 4. TOP SECTION: Overall CGPA Summary Performance Box (directly below Per-Semester SGPAs)
  const summaryBox = document.createElement('div');
  summaryBox.className = 'pdf-summary-box';

  const summaryMain = document.createElement('div');
  summaryMain.className = 'pdf-summary-main';

  const cgpaScore = document.createElement('div');
  cgpaScore.className = 'pdf-cgpa-score';
  cgpaScore.textContent = displayCgpa > 0 ? displayCgpa.toFixed(2) : '0.00';
  summaryMain.appendChild(cgpaScore);

  const summaryDetails = document.createElement('div');
  summaryDetails.className = 'pdf-summary-details';

  const sumLabel = document.createElement('span');
  sumLabel.className = 'pdf-summary-label';
  sumLabel.textContent = 'Overall CGPA';
  summaryDetails.appendChild(sumLabel);

  const sumClass = document.createElement('span');
  sumClass.className = 'pdf-summary-class';
  sumClass.textContent = classification;
  summaryDetails.appendChild(sumClass);

  summaryMain.appendChild(summaryDetails);
  summaryBox.appendChild(summaryMain);

  const summaryStats = document.createElement('div');
  summaryStats.className = 'pdf-summary-stats';

  const stat1 = document.createElement('div');
  stat1.className = 'pdf-stat-col';
  const stat1Val = document.createElement('span');
  stat1Val.className = 'pdf-stat-val';
  stat1Val.textContent = totalCredits > 0 ? totalCredits.toString() : '--';
  const stat1Lbl = document.createElement('span');
  stat1Lbl.className = 'pdf-summary-label';
  stat1Lbl.textContent = 'Total Credits';
  stat1.appendChild(stat1Val);
  stat1.appendChild(stat1Lbl);
  summaryStats.appendChild(stat1);

  const stat2 = document.createElement('div');
  stat2.className = 'pdf-stat-col';
  const stat2Val = document.createElement('span');
  stat2Val.className = 'pdf-stat-val';
  stat2Val.textContent = percentage;
  const stat2Lbl = document.createElement('span');
  stat2Lbl.className = 'pdf-summary-label';
  stat2Lbl.textContent = 'Equivalent %';
  stat2.appendChild(stat2Val);
  stat2.appendChild(stat2Lbl);
  summaryStats.appendChild(stat2);

  summaryBox.appendChild(summaryStats);
  container.appendChild(summaryBox);

  // Render ALL configured semesters in the student's record
  const semestersToRender = state.semesters;

  // 4. Render Semester Course Tables
  semestersToRender.forEach(semester => {
    const semGpaInfo = calculateSemesterGPA(semester);

    const semSec = document.createElement('div');
    semSec.className = 'pdf-sem-section';

    const semHeader = document.createElement('div');
    semHeader.className = 'pdf-sem-header';

    const semTitle = document.createElement('h3');
    semTitle.className = 'pdf-sem-title';
    semTitle.textContent = semester.name;
    semHeader.appendChild(semTitle);

    const semGpaBadge = document.createElement('span');
    semGpaBadge.className = 'pdf-sem-gpa';
    const semPctStr = semGpaInfo.hasGrades ? ` (${(semGpaInfo.gpa * 10).toFixed(2)}%)` : '';
    semGpaBadge.textContent = semGpaInfo.hasGrades ? `SGPA: ${semGpaInfo.gpa.toFixed(2)}${semPctStr} | Credits: ${semGpaInfo.credits}` : 'SGPA: --';
    semHeader.appendChild(semGpaBadge);

    semSec.appendChild(semHeader);

    const table = document.createElement('table');
    table.className = 'pdf-table';

    const thead = document.createElement('thead');
    const trHead = document.createElement('tr');

    const ths = ['#', 'Subject Name', 'Grade', 'Grade Point', 'Credits', 'Quality Points'];
    const widths = ['6%', '44%', '12%', '12%', '12%', '14%'];

    ths.forEach((txt, idx) => {
      const th = document.createElement('th');
      th.textContent = txt;
      th.style.width = widths[idx];
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    let rowIdx = 1;
    semester.courses.forEach(course => {
      const tr = document.createElement('tr');

      const hasGrade = course.grade !== '';
      const gp = hasGrade ? (GRADE_POINTS[course.grade] || 0) : 0;
      const cred = course.credits !== '' ? parseFloat(course.credits) : 0;
      const qp = hasGrade ? (gp * cred).toFixed(1) : '--';

      const tdIdx = document.createElement('td');
      tdIdx.textContent = (rowIdx++).toString();
      tr.appendChild(tdIdx);

      const tdName = document.createElement('td');
      tdName.textContent = course.name || `Subject ${rowIdx}`;
      tr.appendChild(tdName);

      const tdGrade = document.createElement('td');
      tdGrade.textContent = hasGrade ? course.grade : '--';
      tdGrade.style.fontWeight = '700';
      tr.appendChild(tdGrade);

      const tdGp = document.createElement('td');
      tdGp.textContent = hasGrade ? gp.toFixed(1) : '--';
      tr.appendChild(tdGp);

      const tdCred = document.createElement('td');
      tdCred.textContent = cred > 0 ? cred.toString() : '--';
      tr.appendChild(tdCred);

      const tdQp = document.createElement('td');
      tdQp.textContent = qp;
      tdQp.style.fontWeight = '600';
      tr.appendChild(tdQp);

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    semSec.appendChild(table);
    container.appendChild(semSec);
  });

  // Render previous semesters quick input summary if any
  if (state.previousSems && Array.isArray(state.previousSems)) {
    const validPrev = state.previousSems.map((val, idx) => ({ val: parseFloat(val), idx }))
      .filter(item => !isNaN(item.val));

    if (validPrev.length > 0) {
      const prevSec = document.createElement('div');
      prevSec.className = 'pdf-sem-section';

      const prevHeader = document.createElement('div');
      prevHeader.className = 'pdf-sem-header';

      const prevTitle = document.createElement('h3');
      prevTitle.className = 'pdf-sem-title';
      prevTitle.textContent = 'Previous Semester CGPA Records';
      prevHeader.appendChild(prevTitle);

      prevSec.appendChild(prevHeader);

      const table = document.createElement('table');
      table.className = 'pdf-table';

      const thead = document.createElement('thead');
      const trHead = document.createElement('tr');
      ['Semester', 'CGPA'].forEach(txt => {
        const th = document.createElement('th');
        th.textContent = txt;
        trHead.appendChild(th);
      });
      thead.appendChild(trHead);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      const romanMap = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

      validPrev.forEach(item => {
        const tr = document.createElement('tr');
        const tdSem = document.createElement('td');
        tdSem.textContent = `Semester ${romanMap[item.idx] || (item.idx + 1)}`;

        const tdVal = document.createElement('td');
        tdVal.textContent = item.val.toFixed(2);
        tdVal.style.fontWeight = '700';

        tr.appendChild(tdSem);
        tr.appendChild(tdVal);
        tbody.appendChild(tr);
      });

      table.appendChild(tbody);
      prevSec.appendChild(table);
      container.appendChild(prevSec);
    }
  }

  // 5. Footer Note
  const footerNote = document.createElement('div');
  footerNote.className = 'pdf-footer-note';

  const leftP = document.createElement('span');
  leftP.textContent = 'SGPA Calculator • Computer Generated Official Record';

  const rightP = document.createElement('span');
  rightP.textContent = `Generated on ${new Date().toLocaleString()}`;

  footerNote.appendChild(leftP);
  footerNote.appendChild(rightP);
  container.appendChild(footerNote);
}

function generatePDFReport(downloadAsFile) {
  const name = document.getElementById('pdf-student-name') ? document.getElementById('pdf-student-name').value.trim() : '';
  const regNo = document.getElementById('pdf-reg-no') ? document.getElementById('pdf-reg-no').value.trim() : '';
  const department = document.getElementById('pdf-department') ? document.getElementById('pdf-department').value : '';
  const rawDate = document.getElementById('pdf-report-date') ? document.getElementById('pdf-report-date').value : '';

  let dateFormatted = new Date().toLocaleDateString();
  if (rawDate) {
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) {
      dateFormatted = d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }
  }

  buildPdfTemplate({
    name: name,
    regNo: regNo,
    department: department,
    date: dateFormatted
  });

  if (downloadAsFile) {
    const container = document.getElementById('pdf-report-template');
    const wrapper = document.getElementById('pdf-wrapper');
    const safeRegNo = regNo ? regNo.replace(/[^a-zA-Z0-9_-]/g, '') : 'SGPA';
    const filename = `Academic_Report_${safeRegNo}.pdf`;

    // Bring wrapper to foreground for capture
    if (wrapper) {
      wrapper.style.position = 'absolute';
      wrapper.style.top = '0';
      wrapper.style.left = '0';
      wrapper.style.zIndex = '999999';
      wrapper.style.opacity = '1';
      wrapper.style.background = '#ffffff';
    }

    const opt = {
      margin: [6, 6, 6, 6],
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        scrollX: 0,
        scrollY: 0,
        width: 790
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    const cleanup = () => {
      if (wrapper) {
        wrapper.style.zIndex = '-9999';
        wrapper.style.opacity = '0.01';
      }
      closePdfModal();
    };

    setTimeout(() => {
      if (typeof html2pdf !== 'undefined') {
        html2pdf().set(opt).from(container).save().then(() => {
          cleanup();
        }).catch(err => {
          console.error("HTML2PDF download error, falling back to print dialog", err);
          cleanup();
          triggerPrintReport();
        });
      } else {
        cleanup();
        triggerPrintReport();
      }
    }, 150);
  } else {
    triggerPrintReport();
  }
}

function triggerPrintReport() {
  document.body.classList.add('printing-pdf-report');
  window.print();
  document.body.classList.remove('printing-pdf-report');
  closePdfModal();
}

// Run setup on DOM loaded
window.addEventListener('DOMContentLoaded', init);

