document.addEventListener('DOMContentLoaded', async () => {
    // 1. Check Authentication and Role
    const user = Auth.checkAuth('doctor');
    if (!user) return;

    // 2. Populate User Profile Data
    Auth.populateUserInfo();

    // 3. Fetch Dashboard Data
    try {
        const data = await Auth.fetchAPI('/dashboard/doctor');
        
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
    document.getElementById('todayAppointments').textContent = data.stats.todayAppointments;
    document.getElementById('pendingAppointments').textContent = data.stats.pendingAppointments;
    document.getElementById('totalPatients').textContent = data.stats.totalPatients;

    // Populate Today's Schedule Table
    const scheduleBody = document.getElementById('scheduleTableBody');
    if (data.todaySchedule && data.todaySchedule.length > 0) {
        scheduleBody.innerHTML = data.todaySchedule.map(apt => `
            <tr>
                <td style="font-weight: 600; color: var(--primary-light);">${apt.timeSlot}</td>
                <td>${apt.patient?.user?.name || 'N/A'}</td>
                <td>${apt.reason || 'Not specified'}</td>
                <td>
                    <span class="badge ${getBadgeClass(apt.status)}">
                        ${apt.status}
                    </span>
                </td>
                <td>
                    <button class="action-btn" onclick="viewPatient('${apt.patient?._id}')">View History</button>
                </td>
            </tr>
        `).join('');
    } else {
        scheduleBody.innerHTML = '<tr><td colspan="5" style="text-align:center">No appointments scheduled for today</td></tr>';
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

// Stub function for the action button
window.viewPatient = function(id) {
    alert(`Viewing patient history for ID: ${id} (Feature to be implemented in full frontend setup)`);
};
