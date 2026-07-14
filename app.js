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

const DEFAULT_SUBJECTS_COUNT = 5;

let state = {
  subjectCount: DEFAULT_SUBJECTS_COUNT,
  courses: []
};

// Initialize the calculator
function init() {
  try {
    const saved = localStorage.getItem('mec_cgpa_state');
    if (saved) {
      state = JSON.parse(saved);
      if (!state.courses || !Array.isArray(state.courses) || state.courses.length === 0) {
        resetStateToDefault();
      }
    } else {
      resetStateToDefault();
    }
  } catch (e) {
    console.error("Failed to load local storage state, using defaults", e);
    resetStateToDefault();
  }

  setupEventListeners();
  syncSubjectCountInput();
  renderSubjectsTable();
  hideResults();
}

// Reset state memory helper
function resetStateToDefault() {
  state.subjectCount = DEFAULT_SUBJECTS_COUNT;
  state.courses = [];
  for (let i = 0; i < DEFAULT_SUBJECTS_COUNT; i++) {
    state.courses.push(createEmptyCourse(i + 1));
  }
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

// Set up UI Event listeners
function setupEventListeners() {
  const countInput = document.getElementById('subject-count-input');
  countInput.addEventListener('change', handleSubjectCountChange);
  countInput.addEventListener('input', handleSubjectCountChange);

  document.getElementById('calculate-btn').addEventListener('click', calculateCGPA);
  document.getElementById('reset-data-btn').addEventListener('click', resetAllData);
  document.getElementById('export-pdf-btn').addEventListener('click', () => window.print());
}

// Sync the count input box value
function syncSubjectCountInput() {
  const countInput = document.getElementById('subject-count-input');
  if (countInput) {
    countInput.value = state.subjectCount;
  }
}

// Handle changes to the number of subjects input field
function handleSubjectCountChange(e) {
  let val = parseInt(e.target.value, 10);
  if (isNaN(val) || val < 1) {
    return; // Don't do anything on empty or invalid inputs while typing
  }
  
  // Cap at 30 subjects for layout safety
  if (val > 30) {
    val = 30;
    e.target.value = 30;
  }

  if (val === state.subjectCount) {
    return;
  }

  const currentLength = state.courses.length;
  const diff = val - currentLength;

  if (diff > 0) {
    for (let i = 0; i < diff; i++) {
      state.courses.push(createEmptyCourse(currentLength + i + 1));
    }
  } else if (diff < 0) {
    state.courses.splice(val);
  }

  state.subjectCount = val;
  saveState();
  renderSubjectsTable();
  hideResults();
}

// Safely render subjects input rows in the table
function renderSubjectsTable() {
  const tbody = document.getElementById('subjects-tbody');
  const tableCard = document.getElementById('subjects-card');
  
  if (!tbody || !tableCard) return;

  if (state.courses.length > 0) {
    tableCard.classList.remove('hidden');
  } else {
    tableCard.classList.add('hidden');
  }

  tbody.replaceChildren();

  state.courses.forEach((course, index) => {
    const row = document.createElement('tr');
    row.className = 'course-row';
    row.id = `row-${course.id}`;

    // 1. Subject Name Column
    const tdName = document.createElement('td');
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'input-text';
    nameInput.value = course.name;
    nameInput.placeholder = `Subject ${index + 1}`;
    nameInput.addEventListener('change', (e) => {
      course.name = e.target.value.trim();
      saveState();
    });
    tdName.appendChild(nameInput);
    row.appendChild(tdName);

    // 2. Grade Column
    const tdGrade = document.createElement('td');
    const gradeSelect = document.createElement('select');
    gradeSelect.className = 'input-select';
    
    // Placeholder option
    const placeholderGrade = document.createElement('option');
    placeholderGrade.value = '';
    placeholderGrade.textContent = 'Select Grade';
    placeholderGrade.disabled = true;
    if (!course.grade) {
      placeholderGrade.selected = true;
    }
    gradeSelect.appendChild(placeholderGrade);

    Object.keys(GRADE_POINTS).forEach(g => {
      const opt = document.createElement('option');
      opt.value = g;
      opt.textContent = `${g} (${GRADE_POINTS[g]})`;
      if (course.grade === g) {
        opt.selected = true;
      }
      gradeSelect.appendChild(opt);
    });

    gradeSelect.addEventListener('change', (e) => {
      course.grade = e.target.value;
      row.classList.remove('invalid-row'); // Clear validation highlight on select
      saveState();
      hideResults(); // Require calculate click to update results
    });
    tdGrade.appendChild(gradeSelect);
    row.appendChild(tdGrade);

    // 3. Credits Column
    const tdCredits = document.createElement('td');
    const creditsSelect = document.createElement('select');
    creditsSelect.className = 'input-select';

    // Placeholder option
    const placeholderCredits = document.createElement('option');
    placeholderCredits.value = '';
    placeholderCredits.textContent = 'Select Credits';
    placeholderCredits.disabled = true;
    if (!course.credits) {
      placeholderCredits.selected = true;
    }
    creditsSelect.appendChild(placeholderCredits);

    // Values: 0, 1, 2, 3, 4
    [0, 1, 2, 3, 4].forEach(val => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = `${val} Credit${val !== 1 ? 's' : ''}`;
      if (course.credits === val) {
        opt.selected = true;
      }
      creditsSelect.appendChild(opt);
    });

    creditsSelect.addEventListener('change', (e) => {
      const parsedVal = parseInt(e.target.value, 10);
      course.credits = isNaN(parsedVal) ? '' : parsedVal;
      row.classList.remove('invalid-row'); // Clear validation highlight on select
      saveState();
      hideResults(); // Require calculate click to update results
    });
    tdCredits.appendChild(creditsSelect);
    row.appendChild(tdCredits);

    tbody.appendChild(row);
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

// Perform calculations and display results
function calculateCGPA() {
  let hasIncomplete = false;
  
  // Validate fields first
  state.courses.forEach(course => {
    const row = document.getElementById(`row-${course.id}`);
    if (course.grade === '' || course.credits === '') {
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

  const warning = document.getElementById('validation-warning');

  if (hasIncomplete) {
    if (warning) {
      const warningText = document.getElementById('warning-text');
      warningText.textContent = `Please select grades and credit points for all ${state.subjectCount} subjects.`;
      warning.classList.remove('hidden');
    }
    hideResults();
    return;
  }

  // Hide warning if successful
  if (warning) {
    warning.classList.add('hidden');
  }

  // Perform math
  let totalQualityPoints = 0;
  let totalCredits = 0;

  state.courses.forEach(course => {
    const gp = GRADE_POINTS[course.grade] || 0;
    const cred = parseFloat(course.credits) || 0;
    totalQualityPoints += gp * cred;
    totalCredits += cred;
  });

  const cgpa = totalCredits > 0 ? (totalQualityPoints / totalCredits) : 0;

  // Render results
  document.getElementById('cgpa-display-value').textContent = cgpa.toFixed(2);
  document.getElementById('total-credits-display').textContent = totalCredits.toString();
  document.getElementById('percentage-display').textContent = totalCredits > 0 ? (cgpa * 10).toFixed(2) + '%' : '0.00%';

  // Set academic classification description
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

  // Update radial progress SVG gauge
  const fillCircle = document.getElementById('cgpa-gauge-fill');
  if (fillCircle) {
    const circumference = 2 * Math.PI * 40; // r=40
    const percentage = Math.min(Math.max(cgpa / 10, 0), 1);
    const offset = circumference - (percentage * circumference);
    
    fillCircle.style.strokeDasharray = `${circumference}`;
    fillCircle.style.strokeDashoffset = `${offset}`;
    
    // Add dynamic colors to gauge fill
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

  // Animate the results card into view
  const resultsCard = document.getElementById('results-card');
  if (resultsCard) {
    resultsCard.classList.add('show-results');
    resultsCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

// Reset calculations and subject rows
function resetAllData() {
  if (confirm("Are you sure you want to clear all subjects? This will delete all grade and credit selections.")) {
    resetStateToDefault();
    saveState();
    syncSubjectCountInput();
    renderSubjectsTable();
    hideResults();
  }
}

// Run setup on DOM loaded
window.addEventListener('DOMContentLoaded', init);
