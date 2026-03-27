document.addEventListener('DOMContentLoaded', () => {
    // 1. Security Check
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
        alert('Security Error: Please login again.');
        window.location.href = '/index.html';
        return;
    }

    // 2. Welcome Message
    const user = JSON.parse(userStr);
    const welcomeEl = document.getElementById('welcomeMessage');
    if (welcomeEl) {
        welcomeEl.innerText = `Welcome, ${user.name}!`;
    }

    // 3. Load Jobs
    loadWorkerJobs();

    // 4. Logout Button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }
});

// Function to fetch and display jobs
async function loadWorkerJobs() {
    const jobsList = document.getElementById('jobsList');
    if (!jobsList) return;

    try {
        const response = await apiFetch('/jobs', 'GET');
        
        // This makes sure it works whether the backend sends an Array or an Object
        const jobs = Array.isArray(response) ? response : (response.data || response.jobs || []);

        if (jobs.length === 0) {
            jobsList.innerHTML = '<div class="alert alert-info mt-3">No jobs available right now. Check back later!</div>';
            return;
        }

        let html = '';
        jobs.forEach(job => {
            let badgeClass = 'bg-success';
            let statusText = job.status ? job.status.toUpperCase() : 'OPEN';
            
            if (job.status === 'assigned') badgeClass = 'bg-primary';
            if (job.status === 'completed') badgeClass = 'bg-warning text-dark';
            if (job.status === 'paid') badgeClass = 'bg-secondary';

            const jobDate = new Date(job.date).toLocaleDateString();

            html += `
                <div class="card mb-3 shadow-sm border-0 border-start border-4 border-success">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <h5 class="card-title text-success mb-0">${job.title}</h5>
                            <span class="badge ${badgeClass}">${statusText}</span>
                        </div>
                        <p class="card-text text-muted mb-3">${job.description}</p>
                        <div class="row text-sm mb-3">
                            <div class="col-md-6 mb-2"><strong>📍 Location:</strong> ${job.location}</div>
                            <div class="col-md-6 mb-2"><strong>💰 Wage:</strong> ₹${job.wage}</div>
                            <div class="col-md-6 mb-2"><strong>📅 Date:</strong> ${jobDate}</div>
                        </div>
                        <button class="btn btn-success w-100" onclick="acceptJob('${job._id}')">Accept Job</button>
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

// Function to Accept a Job
async function acceptJob(jobId) {
    try {
        await apiFetch(`/jobs/${jobId}/accept`, 'PUT');
        alert('Job accepted successfully!');
        loadWorkerJobs(); 
    } catch (error) {
        alert('Failed to accept job: ' + error.message);
    }
}