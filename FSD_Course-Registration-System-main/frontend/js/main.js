// ============================================
// NexusEdu — Frontend Logic
// ============================================

const API_URL = '/api';
let currentUser = JSON.parse(localStorage.getItem('student')) || null;

// ---- DOM References ----
const authSection = document.getElementById('authSection');
const dashboardSection = document.getElementById('dashboardSection');
const logoutBtn = document.getElementById('logoutBtn');
const welcomeMessage = document.getElementById('welcomeMessage');
const adminPanel = document.getElementById('adminPanel');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const tabIndicator = document.getElementById('tabIndicator');
const authTitle = document.getElementById('authTitle');
const authSubtitle = document.getElementById('authSubtitle');
const courseGrid = document.getElementById('courseGrid');
const enrollmentsList = document.getElementById('enrollmentsList');
const courseSearch = document.getElementById('courseSearch');

let allCourses = [];
let enrolledCourseIds = new Set();

// ---- Initialize ----
function init() {
    if (currentUser) {
        showDashboard();
    } else {
        showAuth();
    }
    setupEventListeners();
    updateDate();
}

// ---- Event Listeners ----
function setupEventListeners() {
    // Auth tabs
    loginTab.addEventListener('click', () => switchTab('login'));
    registerTab.addEventListener('click', () => switchTab('register'));
    document.getElementById('switchToRegister').addEventListener('click', (e) => {
        e.preventDefault();
        switchTab('register');
    });
    document.getElementById('switchToLogin').addEventListener('click', (e) => {
        e.preventDefault();
        switchTab('login');
    });

    // Auth forms
    loginForm.addEventListener('submit', handleLogin);
    registerForm.addEventListener('submit', handleRegister);

    // Dashboard
    logoutBtn.addEventListener('click', handleLogout);
    document.getElementById('addCourseForm').addEventListener('submit', handleAddCourse);

    // Search
    courseSearch.addEventListener('input', handleSearch);

    // Password toggle
    document.querySelectorAll('.toggle-password').forEach(btn => {
        btn.addEventListener('click', function () {
            const input = this.parentElement.querySelector('input');
            if (input.type === 'password') {
                input.type = 'text';
                this.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
            } else {
                input.type = 'password';
                this.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
            }
        });
    });
}

// ---- Tab Switching ----
function switchTab(type) {
    if (type === 'login') {
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        loginForm.classList.add('visible');
        registerForm.classList.remove('visible');
        tabIndicator.classList.remove('right');
        authTitle.textContent = 'Welcome Back';
        authSubtitle.textContent = 'Sign in to continue to your dashboard';
    } else {
        registerTab.classList.add('active');
        loginTab.classList.remove('active');
        registerForm.classList.add('visible');
        loginForm.classList.remove('visible');
        tabIndicator.classList.add('right');
        authTitle.textContent = 'Create Account';
        authSubtitle.textContent = 'Join NexusEdu to manage your courses';
    }
}

// ---- UI Toggles ----
function showAuth() {
    authSection.style.display = 'flex';
    dashboardSection.style.display = 'none';
}

function showDashboard() {
    authSection.style.display = 'none';
    dashboardSection.style.display = 'block';

    // Set user info
    const userName = document.getElementById('userName');
    const userRoleBadge = document.getElementById('userRoleBadge');
    const userAvatar = document.getElementById('userAvatar');

    userName.textContent = currentUser.name;
    userRoleBadge.textContent = currentUser.role === 'admin' ? 'Administrator' : 'Student';

    // Generate avatar initials
    const initials = currentUser.name.split(' ').map(n => n[0]).join('').substring(0, 2);
    userAvatar.textContent = initials.toUpperCase();

    // Greeting based on time of day
    const hour = new Date().getHours();
    let greeting = 'Good evening';
    if (hour < 12) greeting = 'Good morning';
    else if (hour < 17) greeting = 'Good afternoon';
    welcomeMessage.textContent = `${greeting}, ${currentUser.name.split(' ')[0]}! 👋`;

    // Admin panel
    adminPanel.style.display = currentUser.role === 'admin' ? 'block' : 'none';

    loadCourses();
    loadEnrollments();
}

// ---- Date Display ----
function updateDate() {
    const dateEl = document.getElementById('currentDate');
    if (dateEl) {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.textContent = now.toLocaleDateString('en-US', options);
    }
}

// ---- Auth Handlers ----
async function handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('loginSubmitBtn');
    setButtonLoading(btn, true);

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (res.ok) {
            currentUser = data;
            localStorage.setItem('student', JSON.stringify(data));
            showToast('success', `Welcome back, ${data.name}!`);
            setTimeout(() => showDashboard(), 500);
        } else {
            showToast('error', data.message || 'Invalid credentials');
        }
    } catch (err) {
        showToast('error', 'Connection error. Please try again.');
        console.error(err);
    } finally {
        setButtonLoading(btn, false);
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const btn = document.getElementById('registerSubmitBtn');
    setButtonLoading(btn, true);

    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const isAdmin = document.getElementById('regIsAdmin').checked;
    const role = isAdmin ? 'admin' : 'student';

    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, role })
        });
        const data = await res.json();
        if (res.ok) {
            currentUser = data;
            localStorage.setItem('student', JSON.stringify(data));
            showToast('success', 'Account created successfully!');
            setTimeout(() => showDashboard(), 500);
        } else {
            showToast('error', data.message || 'Registration failed');
        }
    } catch (err) {
        showToast('error', 'Connection error. Please try again.');
        console.error(err);
    } finally {
        setButtonLoading(btn, false);
    }
}

function handleLogout() {
    currentUser = null;
    localStorage.removeItem('student');
    enrolledCourseIds.clear();
    showToast('info', 'You have been signed out.');
    setTimeout(() => showAuth(), 300);
}

// ---- Button Loading State ----
function setButtonLoading(btn, loading) {
    const text = btn.querySelector('.btn-text');
    const loader = btn.querySelector('.btn-loader');
    const arrow = btn.querySelector('.btn-arrow');
    if (loading) {
        text.style.display = 'none';
        if (arrow) arrow.style.display = 'none';
        loader.style.display = 'flex';
        btn.disabled = true;
        btn.style.opacity = '0.7';
    } else {
        text.style.display = 'inline';
        if (arrow) arrow.style.display = 'block';
        loader.style.display = 'none';
        btn.disabled = false;
        btn.style.opacity = '1';
    }
}

// ---- Course Logic ----
async function handleAddCourse(e) {
    e.preventDefault();
    const courseCode = document.getElementById('courseCode').value;
    const title = document.getElementById('courseTitle').value;
    const credits = document.getElementById('courseCredits').value;

    try {
        const res = await fetch(`${API_URL}/courses`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ courseCode, title, credits })
        });
        const data = await res.json();
        if (res.ok) {
            showToast('success', `Course "${title}" added successfully!`);
            document.getElementById('addCourseForm').reset();
            loadCourses();
        } else {
            showToast('error', data.message || 'Failed to add course');
        }
    } catch (err) {
        showToast('error', 'Connection error.');
        console.error(err);
    }
}

async function loadCourses() {
    try {
        const res = await fetch(`${API_URL}/courses`);
        allCourses = await res.json();
        renderCourses(allCourses);
        document.getElementById('availableCount').textContent = allCourses.length;
    } catch (err) {
        console.error(err);
    }
}

function renderCourses(courses) {
    const grid = courseGrid;
    const noCourses = document.getElementById('noCourses');

    if (courses.length === 0) {
        grid.style.display = 'none';
        noCourses.style.display = 'flex';
        return;
    }

    grid.style.display = 'grid';
    noCourses.style.display = 'none';
    grid.innerHTML = '';

    courses.forEach((course, index) => {
        const card = document.createElement('div');
        card.className = 'course-card';
        card.style.animationDelay = `${index * 50}ms`;
        card.style.animation = `cardFadeIn 0.4s ease ${index * 50}ms backwards`;

        const isEnrolled = enrolledCourseIds.has(course._id);

        let actionBtn = '';
        if (currentUser.role === 'student') {
            if (isEnrolled) {
                actionBtn = `
                    <div class="btn-enrolled">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                        Enrolled
                    </div>`;
            } else {
                actionBtn = `
                    <button class="btn-enroll" onclick="enroll('${course._id}', this)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        Enroll Now
                    </button>`;
            }
        } else {
            actionBtn = `<div class="admin-label">📋 Course Listed</div>`;
        }

        card.innerHTML = `
            <div class="course-card-header">
                <span class="course-code">${course.courseCode}</span>
                <span class="course-credits">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                    ${course.credits} Credits
                </span>
            </div>
            <div class="course-title">${course.title}</div>
            ${actionBtn}
        `;
        grid.appendChild(card);
    });
}

// Add the card animation keyframes dynamically
if (!document.getElementById('dynamicStyles')) {
    const style = document.createElement('style');
    style.id = 'dynamicStyles';
    style.textContent = `
        @keyframes cardFadeIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);
}

// ---- Enrollment Logic ----
async function loadEnrollments() {
    if (currentUser.role === 'admin') {
        const list = enrollmentsList;
        const noEnrollments = document.getElementById('noEnrollments');
        list.innerHTML = '';
        noEnrollments.style.display = 'flex';
        noEnrollments.querySelector('h3').textContent = 'Admin Mode';
        noEnrollments.querySelector('p').textContent = 'Admins manage courses, not enrollments.';
        document.getElementById('enrolledCount').textContent = '—';
        document.getElementById('totalCredits').textContent = '—';
        return;
    }

    try {
        const res = await fetch(`${API_URL}/enrollments/${currentUser._id}`);
        const enrollments = await res.json();
        const list = enrollmentsList;
        const noEnrollments = document.getElementById('noEnrollments');
        list.innerHTML = '';

        // Track enrolled IDs
        enrolledCourseIds.clear();
        enrollments.forEach(enr => {
            if (enr.course) enrolledCourseIds.add(enr.course._id);
        });

        // Update stats
        document.getElementById('enrolledCount').textContent = enrollments.length;
        const totalCredits = enrollments.reduce((sum, enr) => sum + (enr.course ? enr.course.credits : 0), 0);
        document.getElementById('totalCredits').textContent = totalCredits;

        if (enrollments.length === 0) {
            list.style.display = 'none';
            noEnrollments.style.display = 'flex';
            return;
        }

        list.style.display = 'flex';
        noEnrollments.style.display = 'none';

        enrollments.forEach(enr => {
            if (!enr.course) return;
            const li = document.createElement('li');
            li.className = 'enrollment-item';
            li.innerHTML = `
                <div class="enrollment-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>
                </div>
                <div class="enrollment-details">
                    <span class="enrollment-code">${enr.course.courseCode}</span>
                    <span class="enrollment-title">${enr.course.title}</span>
                </div>
                <span class="enrollment-status">Active</span>
            `;
            list.appendChild(li);
        });

        // Re-render courses to update enroll buttons
        renderCourses(allCourses);

    } catch (err) {
        console.error(err);
    }
}

window.enroll = async function (courseId, btn) {
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner" style="width:16px;height:16px;border-width:2px;"></span> Enrolling...`;
    }

    try {
        const res = await fetch(`${API_URL}/enroll`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId: currentUser._id, courseId })
        });
        const data = await res.json();
        if (res.ok) {
            showToast('success', 'Successfully enrolled in the course!');
            enrolledCourseIds.add(courseId);
            loadEnrollments();
        } else {
            showToast('error', data.message || 'Enrollment failed');
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Enroll Now`;
            }
        }
    } catch (err) {
        showToast('error', 'Connection error.');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Enroll Now`;
        }
        console.error(err);
    }
};

// ---- Search ----
function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    if (!query) {
        renderCourses(allCourses);
        return;
    }
    const filtered = allCourses.filter(c =>
        c.title.toLowerCase().includes(query) ||
        c.courseCode.toLowerCase().includes(query)
    );
    renderCourses(filtered);
}

// ---- Toast Notification System ----
function showToast(type, message) {
    const container = document.getElementById('toastContainer');

    const icons = {
        success: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
        error: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
        info: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        ${icons[type] || icons.info}
        <span class="toast-message">${message}</span>
        <button class="toast-close" onclick="this.parentElement.classList.add('toast-exit'); setTimeout(() => this.parentElement.remove(), 300);">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
    `;

    container.appendChild(toast);

    // Auto remove after 4 seconds
    setTimeout(() => {
        if (toast.parentElement) {
            toast.classList.add('toast-exit');
            setTimeout(() => toast.remove(), 300);
        }
    }, 4000);
}

// ---- Start ----
init();