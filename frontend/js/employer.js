document.addEventListener('DOMContentLoaded', () => {
    // 1. Security Check: Make sure the user is actually logged in
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
        alert('Security Error: Please login again.');
        window.location.href = '/index.html';
        return;
    }

    // 2. Update Welcome Message
    const user = JSON.parse(userStr);
    const welcomeEl = document.getElementById('welcomeMessage');
    if (welcomeEl) {
        welcomeEl.innerText = `Welcome, ${user.name}!`;
    }

    // 3. Load the jobs immediately
    loadEmployerJobs();

    // 4. Handle "Post New Job" Form
    const postJobForm = document.getElementById('postJobForm');
    if (postJobForm) {
        postJobForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const jobData = {
                title: document.getElementById('jobTitle').value,
                description: document.getElementById('jobDescription').value,
                location: document.getElementById('jobLocation').value,
                wage: document.getElementById('jobWage').value,
                date: document.getElementById('jobDate').value
            };

            try {
                // Use our new apiFetch system!
                await apiFetch('/jobs', 'POST', jobData);
                alert('Job posted successfully!');
                postJobForm.reset(); // Clear the form
                loadEmployerJobs();  // Refresh the job list instantly
            } catch (error) {
                alert('Failed to post job: ' + error.message);
            }
        });
    }

    // 5. Handle Logout Button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout(); // This function lives in api.js
        });
    }
});

// Function to fetch and display jobs
async function loadEmployerJobs() {
    const jobsList = document.getElementById('jobsList');
    if (!jobsList) return;

    try {
        // Fetch jobs from the backend
       const response = await apiFetch('/jobs', 'GET');
const jobs = Array.isArray(response) ? response : (response.data || response.jobs || []);
        
        if (jobs.length === 0) {
            jobsList.innerHTML = '<div class="alert alert-info mt-3">You have not posted any jobs yet. Fill out the form to post your first job!</div>';
            return;
        }

        // Build the HTML for the jobs
        let html = '';
        jobs.forEach(job => {
            // Pick the right badge color based on status
            let badgeClass = 'bg-success'; // Open
            if (job.status === 'assigned') badgeClass = 'bg-primary';
            if (job.status === 'completed') badgeClass = 'bg-warning text-dark';
            if (job.status === 'paid') badgeClass = 'bg-secondary';

            // Format the date nicely
            const jobDate = new Date(job.date).toLocaleDateString();

            html += `
                <div class="card mb-3 shadow-sm border-0 border-start border-4 border-primary">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <h5 class="card-title text-primary mb-0">${job.title}</h5>
                            <span class="badge ${badgeClass}">${job.status.toUpperCase()}</span>
                        </div>
                        <p class="card-text text-muted mb-3">${job.description}</p>
                        <div class="row text-sm">
                            <div class="col-md-6 mb-2"><strong>📍 Location:</strong> ${job.location}</div>
                            <div class="col-md-6 mb-2"><strong>💰 Wage:</strong> ₹${job.wage}</div>
                            <div class="col-md-6 mb-2"><strong>📅 Date:</strong> ${jobDate}</div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        jobsList.innerHTML = html;
    } catch (error) {
        console.error('Error loading jobs:', error);
        jobsList.innerHTML = `<div class="alert alert-danger mt-3">Failed to load jobs: ${error.message}</div>`;
    }
}