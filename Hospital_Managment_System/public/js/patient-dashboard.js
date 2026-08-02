document.addEventListener('DOMContentLoaded', async () => {
    // 1. Check Authentication and Role
    const user = Auth.checkAuth('patient');
    if (!user) return;

    // 2. Populate User Profile Data
    Auth.populateUserInfo();

    // 3. Fetch Dashboard Data
    try {
        const data = await Auth.fetchAPI('/dashboard/patient');
        
        if (data && data.success) {
            renderDashboard(data.data);
            
            // Hide loader and show content
            document.getElementById('loader').style.display = 'none';
            document.getElementById('content').style.display = 'block';
        }
    } catch (error) {
        alert('Failed to load dashboard data. Please try again.');
    }
});

function renderDashboard(data) {
    // Populate Stats
    document.getElementById('upcomingAppointments').textContent = data.stats.upcomingAppointments;
    document.getElementById('totalPrescriptions').textContent = data.stats.totalPrescriptions;
    document.getElementById('totalReports').textContent = data.stats.totalReports;

    // Populate Recent Appointments Table
    const aptBody = document.getElementById('appointmentsTableBody');
    if (data.recent.appointments && data.recent.appointments.length > 0) {
        aptBody.innerHTML = data.recent.appointments.map(apt => `
            <tr>
                <td>${new Date(apt.appointmentDate).toLocaleDateString()}</td>
                <td>${apt.timeSlot}</td>
                <td>${apt.doctor?.user?.name || 'N/A'}</td>
                <td>${apt.department?.name || 'N/A'}</td>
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

    // Populate Recent Prescriptions Table
    const pBody = document.getElementById('prescriptionsTableBody');
    if (data.recent.prescriptions && data.recent.prescriptions.length > 0) {
        pBody.innerHTML = data.recent.prescriptions.map(p => `
            <tr>
                <td>${new Date(p.createdAt).toLocaleDateString()}</td>
                <td>${p.doctor?.user?.name || 'N/A'}</td>
            </tr>
        `).join('');
    } else {
        pBody.innerHTML = '<tr><td colspan="2" style="text-align:center">No recent prescriptions</td></tr>';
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
