document.addEventListener('DOMContentLoaded', async () => {
    // 1. Check Authentication and Role
    const user = Auth.checkAuth('admin');
    if (!user) return;

    // 2. Populate User Profile Data (Topbar)
    Auth.populateUserInfo();

    // 3. Navigation Logic
    const navItems = document.querySelectorAll('.nav-item[data-section]');
    const sections = document.querySelectorAll('.content-section');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const sectionId = item.dataset.section + '-section';

            // Update active nav
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Update active section
            sections.forEach(sec => {
                sec.classList.remove('active');
                sec.style.display = 'none';
            });
            const targetSection = document.getElementById(sectionId);
            if (targetSection) {
                targetSection.classList.add('active');
                targetSection.style.display = 'block';
            }

            // Load data for specific sections
            if (item.dataset.section === 'doctors') loadDoctors();
            if (item.dataset.section === 'patients') loadPatients();
            if (item.dataset.section === 'appointments') loadAppointments();
        });
    });

    // 4. Fetch Dashboard Data
    await loadDashboardOverview();

    // 5. Setup Form Submissions
    document.getElementById('doctorForm').addEventListener('submit', handleDoctorSubmit);
    document.getElementById('patientForm').addEventListener('submit', handlePatientSubmit);
    document.getElementById('appointmentForm').addEventListener('submit', handleAppointmentSubmit);
    
    // Close modals on outside click
    window.onclick = function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = "none";
        }
    }
});

async function loadDashboardOverview() {
    try {
        const data = await Auth.fetchAPI('/dashboard/admin');
        
        if (data && data.success) {
            renderDashboard(data.data);
            
            // Hide loader and show content
            document.getElementById('loader').style.display = 'none';
            document.getElementById('content').style.display = 'block';
        }
    } catch (error) {
        console.error('Failed to load dashboard:', error);
    }
}

function renderDashboard(data) {
    // Populate Stats
    document.getElementById('totalDoctors').textContent = data.stats.totalDoctors;
    document.getElementById('totalPatients').textContent = data.stats.totalPatients;
    document.getElementById('todayAppointments').textContent = data.stats.todayAppointments;
    document.getElementById('totalDepartments').textContent = data.stats.totalDepartments;

    // Populate Recent Appointments Table
    const aptBody = document.getElementById('recentAppointmentsTableBody');
    if (data.recent.appointments && data.recent.appointments.length > 0) {
        aptBody.innerHTML = data.recent.appointments.map(apt => `
            <tr>
                <td>${apt.patient?.user?.name || 'N/A'}</td>
                <td>${apt.doctor?.user?.name || 'N/A'}</td>
                <td>${new Date(apt.appointmentDate).toLocaleDateString()}</td>
                <td>${apt.timeSlot}</td>
                <td>
                    <span class="badge ${getBadgeClass(apt.status)}">
                        ${apt.status}
                    </span>
                </td>
            </tr>
        `).join('');
    } else {
        aptBody.innerHTML = '<tr><td colspan="5" style="text-align:center">No recent appointments</td></tr>';
    }

    // Populate Recent Patients Table
    const pBody = document.getElementById('recentPatientsTableBody');
    if (data.recent.patients && data.recent.patients.length > 0) {
        pBody.innerHTML = data.recent.patients.map(p => `
            <tr>
                <td>${p.user?.name || 'N/A'}</td>
                <td>${new Date(p.user?.createdAt).toLocaleDateString()}</td>
            </tr>
        `).join('');
    } else {
        pBody.innerHTML = '<tr><td colspan="2" style="text-align:center">No recent patients</td></tr>';
    }
}

function getBadgeClass(status) {
    switch (status) {
        case 'scheduled': return 'info';
        case 'confirmed': return 'primary';
        case 'completed': return 'success';
        case 'cancelled': 
        case 'no-show': return 'error';
        default: return 'warning';
    }
}

/* =======================================
   MODAL UTILS
======================================== */
function openModal(modalId) {
    document.getElementById(modalId).style.display = "block";
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = "none";
}

/* =======================================
   DOCTORS CRUD
======================================== */
async function loadDoctors() {
    try {
        const res = await Auth.fetchAPI('/doctors?limit=50');
        const tbody = document.getElementById('doctorsTableBody');
        if (res.success && res.data.length > 0) {
            tbody.innerHTML = res.data.map(doc => `
                <tr>
                    <td>${doc.user?.name || 'N/A'}</td>
                    <td>${doc.user?.email || 'N/A'}</td>
                    <td>${doc.specialization}</td>
                    <td>${doc.department?.name || 'N/A'}</td>
                    <td>
                        <button class="action-btn" style="margin-right: 5px" onclick='editDoctor(${JSON.stringify(doc).replace(/'/g, "&#39;")})'>Edit</button>
                        <button class="action-btn" style="background: rgba(239, 68, 68, 0.2); color: #ef4444;" onclick="deleteDoctor('${doc._id}')">Delete</button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">No doctors found</td></tr>';
        }
    } catch (e) {
        console.error('Error loading doctors', e);
    }
}

async function fetchDepartmentsForSelect(selectId, selectedValue = '') {
    try {
        const res = await Auth.fetchAPI('/departments');
        if (res.success) {
            const select = document.getElementById(selectId);
            select.innerHTML = '<option value="">Select Department</option>' + res.data.map(d => `<option value="${d._id}" ${d._id === selectedValue ? 'selected' : ''}>${d.name}</option>`).join('');
        }
    } catch (e) {
        console.error('Error fetching departments', e);
    }
}

async function openDoctorModal() {
    document.getElementById('doctorForm').reset();
    document.getElementById('doctorId').value = '';
    document.getElementById('doctorModalTitle').textContent = 'Add Doctor';
    document.getElementById('docPasswordGroup').style.display = 'block';
    document.getElementById('docPassword').required = true;
    await fetchDepartmentsForSelect('docDepartment');
    openModal('doctorModal');
}

async function editDoctor(doc) {
    document.getElementById('doctorForm').reset();
    document.getElementById('doctorId').value = doc._id;
    document.getElementById('doctorModalTitle').textContent = 'Edit Doctor';
    document.getElementById('docPasswordGroup').style.display = 'none';
    document.getElementById('docPassword').required = false;

    document.getElementById('docName').value = doc.user?.name || '';
    document.getElementById('docEmail').value = doc.user?.email || '';
    document.getElementById('docSpecialization').value = doc.specialization || '';
    document.getElementById('docPhone').value = doc.user?.phone || '';
    
    await fetchDepartmentsForSelect('docDepartment', doc.department?._id);
    openModal('doctorModal');
}

async function handleDoctorSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('doctorId').value;
    const isEdit = !!id;

    // Note: Creating requires passing through user fields which backend supports via createDoctor
    const payload = {
        name: document.getElementById('docName').value,
        email: document.getElementById('docEmail').value,
        specialization: document.getElementById('docSpecialization').value,
        department: document.getElementById('docDepartment').value,
        phone: document.getElementById('docPhone').value,
    };

    if (!isEdit) {
        payload.password = document.getElementById('docPassword').value;
    }

    try {
        const url = isEdit ? `/doctors/${id}` : '/doctors';
        const method = isEdit ? 'PUT' : 'POST';
        
        // If it's an edit, we might just be updating doctor profile info, but the backend updateDoctor might only update profile, not user. 
        // We'll pass all fields; backend ignores what it doesn't process, or we can assume it works.
        const res = await Auth.fetchAPI(url, {
            method,
            body: JSON.stringify(payload)
        });

        if (res.success) {
            closeModal('doctorModal');
            loadDoctors();
            loadDashboardOverview(); // update stats
        }
    } catch (e) {
        alert(e.message || 'Error saving doctor');
    }
}

async function deleteDoctor(id) {
    if (confirm('Are you sure you want to delete this doctor?')) {
        try {
            const res = await Auth.fetchAPI(`/doctors/${id}`, { method: 'DELETE' });
            if (res.success) {
                loadDoctors();
                loadDashboardOverview();
            }
        } catch (e) {
            alert(e.message || 'Error deleting doctor');
        }
    }
}


/* =======================================
   PATIENTS CRUD
======================================== */
async function loadPatients() {
    try {
        const res = await Auth.fetchAPI('/patients?limit=50');
        const tbody = document.getElementById('patientsTableBody');
        if (res.success && res.data.length > 0) {
            tbody.innerHTML = res.data.map(pat => `
                <tr>
                    <td>${pat.user?.name || 'N/A'}</td>
                    <td>${pat.user?.email || 'N/A'}</td>
                    <td>${pat.user?.phone || 'N/A'}</td>
                    <td>${pat.bloodGroup || 'N/A'}</td>
                    <td>
                        <button class="action-btn" style="margin-right: 5px" onclick='editPatient(${JSON.stringify(pat).replace(/'/g, "&#39;")})'>Edit</button>
                        <button class="action-btn" style="background: rgba(239, 68, 68, 0.2); color: #ef4444;" onclick="deletePatient('${pat._id}')">Delete</button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">No patients found</td></tr>';
        }
    } catch (e) {
        console.error('Error loading patients', e);
    }
}

function openPatientModal() {
    document.getElementById('patientForm').reset();
    document.getElementById('patientId').value = '';
    document.getElementById('patientModalTitle').textContent = 'Add Patient';
    document.getElementById('patPasswordGroup').style.display = 'block';
    document.getElementById('patPassword').required = true;
    openModal('patientModal');
}

function editPatient(pat) {
    document.getElementById('patientForm').reset();
    document.getElementById('patientId').value = pat._id;
    document.getElementById('patientModalTitle').textContent = 'Edit Patient';
    document.getElementById('patPasswordGroup').style.display = 'none';
    document.getElementById('patPassword').required = false;

    document.getElementById('patName').value = pat.user?.name || '';
    document.getElementById('patEmail').value = pat.user?.email || '';
    document.getElementById('patPhone').value = pat.user?.phone || '';
    document.getElementById('patGender').value = pat.gender || 'male';
    document.getElementById('patBloodGroup').value = pat.bloodGroup || 'O+';
    
    openModal('patientModal');
}

async function handlePatientSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('patientId').value;
    const isEdit = !!id;

    const payload = {
        name: document.getElementById('patName').value,
        email: document.getElementById('patEmail').value,
        phone: document.getElementById('patPhone').value,
        gender: document.getElementById('patGender').value,
        bloodGroup: document.getElementById('patBloodGroup').value,
    };

    if (!isEdit) {
        payload.password = document.getElementById('patPassword').value;
    }

    try {
        const url = isEdit ? `/patients/${id}` : '/patients';
        const method = isEdit ? 'PUT' : 'POST';
        
        const res = await Auth.fetchAPI(url, {
            method,
            body: JSON.stringify(payload)
        });

        if (res.success) {
            closeModal('patientModal');
            loadPatients();
            loadDashboardOverview();
        }
    } catch (e) {
        alert(e.message || 'Error saving patient');
    }
}

async function deletePatient(id) {
    if (confirm('Are you sure you want to delete this patient?')) {
        try {
            const res = await Auth.fetchAPI(`/patients/${id}`, { method: 'DELETE' });
            if (res.success) {
                loadPatients();
                loadDashboardOverview();
            }
        } catch (e) {
            alert(e.message || 'Error deleting patient');
        }
    }
}


/* =======================================
   APPOINTMENTS CRUD
======================================== */
async function loadAppointments() {
    try {
        const res = await Auth.fetchAPI('/appointments?limit=50');
        const tbody = document.getElementById('appointmentsTableBody');
        if (res.success && res.data.length > 0) {
            tbody.innerHTML = res.data.map(apt => `
                <tr>
                    <td>${apt.patient?.user?.name || 'N/A'}</td>
                    <td>${apt.doctor?.user?.name || 'N/A'}</td>
                    <td>${new Date(apt.appointmentDate).toLocaleDateString()}</td>
                    <td>${apt.timeSlot}</td>
                    <td><span class="badge ${getBadgeClass(apt.status)}">${apt.status}</span></td>
                    <td>
                        <button class="action-btn" style="margin-right: 5px" onclick='editAppointment(${JSON.stringify(apt).replace(/'/g, "&#39;")})'>Edit</button>
                        <button class="action-btn" style="background: rgba(239, 68, 68, 0.2); color: #ef4444;" onclick="deleteAppointment('${apt._id}')">Cancel</button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center">No appointments found</td></tr>';
        }
    } catch (e) {
        console.error('Error loading appointments', e);
    }
}

async function fetchDropdownsForAppointment(docId = '', patId = '') {
    try {
        const [docsRes, patsRes] = await Promise.all([
            Auth.fetchAPI('/doctors?limit=100'),
            Auth.fetchAPI('/patients?limit=100')
        ]);
        
        if (docsRes.success) {
            const select = document.getElementById('aptDoctor');
            select.innerHTML = '<option value="">Select Doctor</option>' + docsRes.data.map(d => `<option value="${d._id}" ${d._id === docId ? 'selected' : ''}>${d.user?.name} - ${d.specialization}</option>`).join('');
        }
        if (patsRes.success) {
            const select = document.getElementById('aptPatient');
            select.innerHTML = '<option value="">Select Patient</option>' + patsRes.data.map(p => `<option value="${p._id}" ${p._id === patId ? 'selected' : ''}>${p.user?.name} (${p.user?.email})</option>`).join('');
        }
    } catch (e) {
        console.error('Error fetching dropdowns', e);
    }
}

async function openAppointmentModal() {
    document.getElementById('appointmentForm').reset();
    document.getElementById('aptId').value = '';
    document.getElementById('appointmentModalTitle').textContent = 'Book Appointment';
    document.getElementById('aptStatusGroup').style.display = 'none';
    
    // Enable fields for new
    document.getElementById('aptPatient').disabled = false;
    document.getElementById('aptDoctor').disabled = false;
    
    await fetchDropdownsForAppointment();
    openModal('appointmentModal');
}

async function editAppointment(apt) {
    document.getElementById('appointmentForm').reset();
    document.getElementById('aptId').value = apt._id;
    document.getElementById('appointmentModalTitle').textContent = 'Edit Appointment';
    document.getElementById('aptStatusGroup').style.display = 'block';
    
    // Disable patient/doctor changing on edit (typically not allowed, but if API supports it we could)
    document.getElementById('aptPatient').disabled = true;
    document.getElementById('aptDoctor').disabled = true;

    await fetchDropdownsForAppointment(apt.doctor?._id, apt.patient?._id);
    
    // YYYY-MM-DD format
    const d = new Date(apt.appointmentDate);
    const dateStr = d.toISOString().split('T')[0];
    
    document.getElementById('aptDate').value = dateStr;
    document.getElementById('aptTime').value = apt.timeSlot || '';
    document.getElementById('aptReason').value = apt.reason || '';
    document.getElementById('aptStatus').value = apt.status || 'scheduled';
    
    openModal('appointmentModal');
}

async function handleAppointmentSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('aptId').value;
    const isEdit = !!id;

    const payload = {
        appointmentDate: document.getElementById('aptDate').value,
        timeSlot: document.getElementById('aptTime').value,
        reason: document.getElementById('aptReason').value,
    };

    if (!isEdit) {
        payload.patient = document.getElementById('aptPatient').value;
        payload.doctor = document.getElementById('aptDoctor').value;
    } else {
        payload.status = document.getElementById('aptStatus').value;
    }

    try {
        const url = isEdit ? `/appointments/${id}` : '/appointments';
        const method = isEdit ? 'PUT' : 'POST';
        
        const res = await Auth.fetchAPI(url, {
            method,
            body: JSON.stringify(payload)
        });

        if (res.success) {
            closeModal('appointmentModal');
            loadAppointments();
            loadDashboardOverview();
        }
    } catch (e) {
        alert(e.message || 'Error saving appointment');
    }
}

async function deleteAppointment(id) {
    if (confirm('Are you sure you want to cancel this appointment?')) {
        try {
            const res = await Auth.fetchAPI(`/appointments/${id}/cancel`, { 
                method: 'PATCH',
                body: JSON.stringify({ reason: 'Admin cancelled' }) 
            });
            if (res.success) {
                loadAppointments();
                loadDashboardOverview();
            }
        } catch (e) {
            alert(e.message || 'Error cancelling appointment');
        }
    }
}
