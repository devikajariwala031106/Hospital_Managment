document.addEventListener('DOMContentLoaded', async () => {
    // 1. Check Authentication (works for any role)
    const user = Auth.checkAuth();
    if (!user) return;

    Auth.populateUserInfo();

    // 2. Setup Back Button Navigation
    const backBtn = document.getElementById('backToDashboardBtn');
    backBtn.addEventListener('click', (e) => {
        e.preventDefault();
        Auth.redirectBasedOnRole(user.role);
    });

    // 3. Pre-fill Profile Form
    try {
        const data = await Auth.fetchAPI('/auth/me');
        if (data && data.success) {
            document.getElementById('profileEmail').value = data.data.user.email;
            document.getElementById('profileName').value = data.data.user.name;
            document.getElementById('profilePhone').value = data.data.user.phone || '';
        }
    } catch (error) {
        showAlert('profileAlert', 'Failed to load profile data', 'error');
    }

    // 4. Handle Profile Update
    document.getElementById('profileForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('profileName').value;
        const phone = document.getElementById('profilePhone').value;

        try {
            const data = await Auth.fetchAPI('/auth/me', {
                method: 'PUT',
                body: JSON.stringify({ name, phone })
            });

            if (data.success) {
                // Update local storage user data
                const currentUser = JSON.parse(localStorage.getItem('user'));
                currentUser.name = name;
                localStorage.setItem('user', JSON.stringify(currentUser));
                Auth.populateUserInfo();
                
                showAlert('profileAlert', 'Profile updated successfully!', 'success');
            }
        } catch (error) {
            showAlert('profileAlert', error.message || 'Failed to update profile', 'error');
        }
    });

    // 5. Handle Password Change
    document.getElementById('securityForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;

        try {
            const data = await Auth.fetchAPI('/auth/change-password', {
                method: 'PUT',
                body: JSON.stringify({ currentPassword, newPassword })
            });

            if (data.success) {
                // Update token
                if (data.data && data.data.token) {
                    localStorage.setItem('token', data.data.token);
                }
                document.getElementById('securityForm').reset();
                showAlert('securityAlert', 'Password changed successfully!', 'success');
            }
        } catch (error) {
            showAlert('securityAlert', error.message || 'Failed to change password', 'error');
        }
    });
});

function showAlert(elementId, message, type) {
    const alertEl = document.getElementById(elementId);
    alertEl.textContent = message;
    alertEl.className = `alert ${type}`;
    alertEl.style.display = 'block';
    setTimeout(() => {
        alertEl.style.display = 'none';
    }, 5000);
}
