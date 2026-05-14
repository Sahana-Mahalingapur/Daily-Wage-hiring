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
        welcomeEl.innerText = window.t('welcome') + user.name + '!';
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
            jobsList.innerHTML = `<div class="alert alert-info mt-3">${window.t('noJobs')}</div>`;
            return;
        }

        let html = '';
        for (const job of jobs) {
            let badgeClass = 'bg-success';
            let statusText = job.status ? window.t(job.status.toLowerCase()) : window.t('open');
            let statusLower = job.status ? job.status.toLowerCase() : 'open';
            
            // Adjust status locally based on arrays
            const isApplicant = job.applicants && job.applicants.includes(user._id);
            const isAssigned = job.assignedWorkers && job.assignedWorkers.includes(user._id);

            if (isAssigned && statusLower !== 'completed' && statusLower !== 'paid') {
                statusLower = 'assigned';
                statusText = window.t('assigned');
                badgeClass = 'bg-primary';
            } else if (isApplicant && statusLower === 'open') {
                statusLower = 'pending';
                statusText = window.t('pending');
                badgeClass = 'bg-info text-dark';
            } else {
                if (statusLower === 'assigned') badgeClass = 'bg-primary';
                if (statusLower === 'completed') badgeClass = 'bg-warning text-dark';
                if (statusLower === 'paid') badgeClass = 'bg-secondary';
            }

            const jobDate = new Date(job.date).toLocaleDateString();

            // Translate dynamic content
            const translatedTitle = await window.translateDynamicText(job.title);
            const translatedDescription = await window.translateDynamicText(job.description);

            // Create text string to be read aloud (removing special characters that mess with speech)
            const speechText = `${translatedTitle}. ${translatedDescription}. ${window.t('location')} ${job.location}. ${window.t('wage')} ${job.wage} rupees.`.replace(/'/g, "");

            html += `
                <div class="card mb-3 shadow-sm border-0 border-start border-4 border-success">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <h5 class="card-title text-success mb-0">
                                ${translatedTitle}
                                <button class="btn btn-sm btn-outline-secondary ms-2 rounded-circle" onclick="window.speakText('${speechText}')" title="Listen to job details">
                                    🔊
                                </button>
                            </h5>
                            <span class="badge ${badgeClass}">${statusText}</span>
                        </div>
                        <p class="card-text text-muted mb-3">${translatedDescription}</p>
                        <div class="row text-sm mb-3">
                            <div class="col-md-4 mb-2"><strong>${window.t('location')}</strong> ${job.location}</div>
                            <div class="col-md-4 mb-2"><strong>${window.t('wage')}</strong>${job.wage}</div>
                            <div class="col-md-4 mb-2"><strong>${window.t('date')}</strong> ${jobDate}</div>
                            <div class="col-md-4 mb-2"><strong>${window.t('trade')}</strong> ${job.workType || 'Field job'}</div>
                            <div class="col-md-4 mb-2"><strong>${window.t('vacancies')}</strong> ${job.vacancies || 1}</div>
                            <div class="col-md-4 mb-2"><strong>${window.t('gender')}</strong> ${job.preferredGender || 'Any'}</div>
                            <div class="col-md-4 mb-2"><strong>${window.t('age')}</strong> ${job.preferredAge || 'Any'}</div>
                            <div class="col-md-4 mb-2"><strong>${window.t('experience')}</strong> ${job.requiredExperience ? job.requiredExperience + ' Yrs' : 'None'}</div>
                            <div class="col-md-4 mb-2"><strong>${window.t('qualification')}</strong> ${job.requiredQualification || 'None'}</div>
                        </div>
                        ${
                            (!job.status || statusLower === 'open') 
                            ? `<button class="btn btn-success w-100" onclick="applyJob('${job._id}')">${window.t('applyJob') || 'Apply for Job'}</button>`
                            : (statusLower === 'pending'
                                ? `<button class="btn btn-secondary w-100 mt-2" disabled>${window.t('pending')}</button>
                                   <button class="btn btn-danger w-100 mt-2" onclick="deleteJob('${job._id}')">${window.t('cancelApplication')}</button>`
                                : (statusLower === 'assigned' 
                                    ? `<button class="btn btn-danger w-100 mt-2" onclick="deleteJob('${job._id}')">${window.t('deleteJob')}</button>` 
                                    : '')
                            )
                        }
                    </div>
                </div>
            `;
        }
        
        jobsList.innerHTML = html;
    } catch (error) {
        console.error('Error loading jobs:', error);
        jobsList.innerHTML = `<div class="alert alert-danger mt-3">Failed to load jobs: ${error.message}</div>`;
    }
}

// Function to Apply for a Job
async function applyJob(jobId) {
    try {
        await apiFetch(`/jobs/${jobId}/apply`, 'PUT');
        alert('Applied successfully! Waiting for employer approval.');
        loadWorkerJobs(); 
    } catch (error) {
        alert('Failed to apply for job: ' + error.message);
    }
}

// Function to Withdraw / Delete a Job
async function deleteJob(jobId) {
    if (!confirm('Are you sure you want to withdraw from this job?')) return;

    try {
        await apiFetch(`/jobs/${jobId}`, 'DELETE');
        alert('Successfully withdrawn from the job!');
        loadWorkerJobs(); 
    } catch (error) {
        alert('Failed to withdraw from job: ' + error.message);
    }
}