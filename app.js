// Grade points lookup map matching MEC specifications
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
  { name: 'Tamil -', credits: 1 }
];

const SYLLABUS_PRESETS = {
  sem1: [
    { name: 'Matrices and Calculus', credits: 4 },
    { name: 'Engineering Physics', credits: 3 },
    { name: 'Engineering Chemistry', credits: 3 },
    { name: 'Problem Solving and Python Programming', credits: 3 },
    { name: 'Physics and Chemistry Lab', credits: 1 },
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
  semesters: []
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

  const sem2Courses = [];
  SYLLABUS_PRESETS.sem2.forEach((item, index) => {
    sem2Courses.push({
      id: `c-sem2-${index + 1}-${Math.floor(Math.random() * 1000)}`,
      name: item.name,
      grade: '',
      credits: item.credits
    });
  });

  const sem3Courses = [];
  SYLLABUS_PRESETS.sem3.forEach((item, index) => {
    sem3Courses.push({
      id: `c-sem3-${index + 1}-${Math.floor(Math.random() * 1000)}`,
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
      },
      {
        id: `sem-${Date.now()}-2`,
        name: 'Semester II',
        preset: 'sem2',
        subjectCount: SYLLABUS_PRESETS.sem2.length,
        courses: sem2Courses
      },
      {
        id: `sem-${Date.now()}-3`,
        name: 'Semester III',
        preset: 'sem3',
        subjectCount: SYLLABUS_PRESETS.sem3.length,
        courses: sem3Courses
      }
    ]
  };
}

// Migrate legacy single-semester state to new multi-semester schema
function migrateState(savedState) {
  if (savedState && Array.isArray(savedState.semesters)) {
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
      ]
    };
  }

  return getInitialDefaultState();
}

// Initialize the calculator
function init() {
  try {
    const saved = localStorage.getItem('mec_cgpa_state');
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
    localStorage.setItem('mec_cgpa_state', JSON.stringify(state));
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
  document.getElementById('export-pdf-btn').addEventListener('click', () => window.print());

  const addSemBtn = document.getElementById('add-semester-btn');
  if (addSemBtn) {
    addSemBtn.addEventListener('click', addSemester);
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
    custom: 'Custom Semester'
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
      { value: 'custom', text: 'Custom Semester' }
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
    gpaBadge.textContent = semGpaInfo.hasGrades ? `GPA: ${semGpaInfo.gpa.toFixed(2)}` : 'GPA: --';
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

        const semGpa = calculateSemesterGPA(semester);
        gpaBadge.textContent = semGpa.hasGrades ? `GPA: ${semGpa.gpa.toFixed(2)}` : 'GPA: --';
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

        let newSemCredits = 0;
        semester.courses.forEach(c => {
          if (c.credits !== '') newSemCredits += parseFloat(c.credits);
        });
        creditsBadge.textContent = `${newSemCredits} Credits`;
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
  let hasIncomplete = false;

  state.semesters.forEach(semester => {
    semester.courses.forEach(course => {
      const row = document.getElementById(`row-${course.id}`);
      if (course.name === '' || course.grade === '' || course.credits === '') {
        hasIncomplete = true;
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

  const warning = document.getElementById('validation-warning');

  if (hasIncomplete) {
    if (warning) {
      const warningText = document.getElementById('warning-text');
      warningText.textContent = "Please enter subjects, grades, and credit points for all courses in all semesters.";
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

  state.semesters.forEach(semester => {
    semester.courses.forEach(course => {
      const gp = GRADE_POINTS[course.grade] || 0;
      const cred = parseFloat(course.credits) || 0;
      totalQualityPoints += gp * cred;
      totalCredits += cred;
    });
  });

  const cgpa = totalCredits > 0 ? (totalQualityPoints / totalCredits) : 0;

  document.getElementById('cgpa-display-value').textContent = cgpa.toFixed(2);
  document.getElementById('total-credits-display').textContent = totalCredits.toString();
  document.getElementById('percentage-display').textContent = totalCredits > 0 ? (cgpa * 10).toFixed(2) + '%' : '0.00%';

  const classEl = document.getElementById('cgpa-classification');
  let classification = "-";
  if (totalCredits > 0) {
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
      renderSemesters();
      hideResults();
    }
  );
}

// Run setup on DOM loaded
window.addEventListener('DOMContentLoaded', init);
