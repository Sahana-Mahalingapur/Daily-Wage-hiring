document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const roleSelect = document.getElementById('regRole');
    const workerFields = document.getElementById('workerFields');

    // Toggle Worker Fields
    if (roleSelect) {
        roleSelect.addEventListener('change', (e) => {
            if (e.target.value === 'worker') {
                workerFields.classList.remove('d-none');
            } else {
                workerFields.classList.add('d-none');
            }
        });
    }

    // Login Submission
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;

            try {
                const data = await apiFetch('/auth/login', 'POST', { email, password });
                saveAndRedirect(data);
            } catch (error) {
                alert("Login Failed: " + error.message);
            }
        });
    }

    // Register Submission
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const payload = {
                name: document.getElementById('regName').value,
                email: document.getElementById('regEmail').value,
                password: document.getElementById('regPassword').value,
                phone: document.getElementById('regPhone').value,
                role: document.getElementById('regRole').value
            };

            if (payload.role === 'worker') {
                const skillsInput = document.getElementById('regSkills').value;
                payload.skills = skillsInput ? skillsInput.split(',').map(s => s.trim()) : [];
                payload.expectedWage = document.getElementById('regWage').value || 0;
            }

            try {
                const data = await apiFetch('/auth/register', 'POST', payload);
                saveAndRedirect(data);
            } catch (error) {
                alert("Registration Failed: " + error.message);
            }
        });
    }
});

// Save token and route user
function saveAndRedirect(userData) {
    localStorage.setItem('token', userData.token);
    
    // Save user info without the token
    const userToSave = { ...userData };
    delete userToSave.token;
    localStorage.setItem('user', JSON.stringify(userToSave));

    if (userData.role === 'employer') {
        window.location.href = '/employer-dashboard.html';
    } else {
        window.location.href = '/worker-dashboard.html';
    }
}