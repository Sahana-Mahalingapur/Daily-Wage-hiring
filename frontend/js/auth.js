document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const roleSelect = document.getElementById('regRole');
    const workerFields = document.getElementById('workerFields');

    const tradeSelect = document.getElementById('regTrade');
    const subSkillsWrapper = document.getElementById('subSkillsWrapper');
    const subSkillsContainer = document.getElementById('subSkillsContainer');

    const tradeSubSkills = {
        'Electrician': ['CCTV', 'AC', 'Inverter', 'TV', 'Elevator', 'Panel Wiring', 'Motor Winding'],
        'Plumber': ['Pipe Fitting', 'Motor Installation', 'Leak Repair', 'Water Heater', 'Sanitary Fittings'],
        'Mason': ['Brick Laying', 'Plastering', 'Tile Fixing', 'Concrete Work'],
        'Carpenter': ['Furniture Making', 'Door/Window Fitting', 'Wood Polishing', 'Repair Work'],
        'Painter': ['Interior Painting', 'Exterior Painting', 'Wall Putty', 'Texture Painting']
    };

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

    // Dynamic Sub-skills
    if (tradeSelect) {
        tradeSelect.addEventListener('change', (e) => {
            const selectedTrade = e.target.value;
            subSkillsContainer.innerHTML = ''; // Clear previous

            if (selectedTrade && tradeSubSkills[selectedTrade]) {
                const skills = tradeSubSkills[selectedTrade];
                let html = '<div class="row">';
                skills.forEach(skill => {
                    html += `
                        <div class="col-md-6 mb-2">
                            <div class="form-check">
                                <input class="form-check-input subskill-checkbox" type="checkbox" value="${skill}" id="skill_${skill.replace(/\s+/g, '_')}">
                                <label class="form-check-label" for="skill_${skill.replace(/\s+/g, '_')}">
                                    ${skill}
                                </label>
                            </div>
                        </div>
                    `;
                });
                html += '</div>';
                subSkillsContainer.innerHTML = html;
                subSkillsWrapper.classList.remove('d-none');
            } else {
                subSkillsWrapper.classList.add('d-none');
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
                payload.primaryTrade = document.getElementById('regTrade').value;
                
                // Get checked subskills
                const checkedSkills = Array.from(document.querySelectorAll('.subskill-checkbox:checked')).map(cb => cb.value);
                payload.skills = checkedSkills;

                payload.expectedWage = document.getElementById('regWage').value || 0;
                payload.language = document.getElementById('regLanguage').value;
                payload.gender = document.getElementById('regGender').value;
                payload.age = document.getElementById('regAge').value;
                payload.experience = document.getElementById('regExperience').value || 0;
                payload.qualification = document.getElementById('regQualification').value;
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