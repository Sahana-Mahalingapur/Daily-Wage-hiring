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
        welcomeEl.innerText = window.t('welcome') + user.name + '!';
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
                date: document.getElementById('jobDate').value,
                workType: document.getElementById('jobWorkType').value,
                vacancies: document.getElementById('jobVacancies').value,
                preferredGender: document.getElementById('jobPreferredGender').value,
                preferredAge: document.getElementById('jobPreferredAge').value,
                requiredExperience: document.getElementById('jobRequiredExperience').value || 0,
                requiredQualification: document.getElementById('jobRequiredQualification').value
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
            jobsList.innerHTML = `<div class="alert alert-info mt-3">${window.t('noPostedJobs')}</div>`;
            return;
        }

        // Build the HTML for the jobs
        let html = '';
        jobs.forEach(job => {
            // Pick the right badge color based on status
            let badgeClass = 'bg-success'; // Open
            let statusText = job.status ? window.t(job.status.toLowerCase()) : window.t('open');
            let statusLower = job.status ? job.status.toLowerCase() : 'open';

            if (statusLower === 'pending') badgeClass = 'bg-info text-dark';
            if (statusLower === 'assigned') badgeClass = 'bg-primary';
            if (statusLower === 'completed') badgeClass = 'bg-warning text-dark';
            if (statusLower === 'paid') badgeClass = 'bg-secondary';

            // Format the date nicely
            const jobDate = new Date(job.date).toLocaleDateString();

            // Build worker details string
            let workerInfo = '';
            let actionButtons = '';
            if (job.assignedWorkers && job.assignedWorkers.length > 0) {
                workerInfo += `<div class="mt-3 p-2 bg-dark rounded border border-secondary text-light">
                                <span class="text-info">Assigned Workers (${job.assignedWorkers.length}/${job.vacancies || 1}):</span><br>`;
                job.assignedWorkers.forEach(worker => {
                    const tradeText = worker.primaryTrade ? `<strong>${window.t('trade')}</strong> ${worker.primaryTrade} <br>` : '';
                    const skillsText = worker.skills && worker.skills.length > 0 ? `<strong>${window.t('specializations')}</strong> ${worker.skills.join(', ')} <br>` : '';
                    workerInfo += `
                        <div class="border-bottom border-secondary mb-2 pb-2">
                            <strong>${window.t('name')}</strong> ${worker.name} <br>
                            <strong>${window.t('phone')}</strong> ${worker.phone} <br>
                            ${tradeText}
                            ${skillsText}
                        </div>
                    `;
                });
                workerInfo += `</div>`;
            }

            if (statusLower === 'open' && job.applicants && job.applicants.length > 0) {
                workerInfo += `<div class="mt-3 p-2 bg-secondary rounded text-light">
                                <span class="text-warning">Applicants (${job.applicants.length}):</span><br>`;
                job.applicants.forEach(applicant => {
                    const tradeText = applicant.primaryTrade ? `<strong>${window.t('trade')}</strong> ${applicant.primaryTrade} <br>` : '';
                    const skillsText = applicant.skills && applicant.skills.length > 0 ? `<strong>${window.t('specializations')}</strong> ${applicant.skills.join(', ')} <br>` : '';
                    workerInfo += `
                        <div class="bg-dark p-2 rounded mt-2">
                            <strong>${window.t('name')}</strong> ${applicant.name} <br>
                            <strong>${window.t('phone')}</strong> ${applicant.phone} <br>
                            ${tradeText}
                            ${skillsText}
                            <strong>${window.t('age')}</strong> ${applicant.age || 'N/A'} | 
                            <strong>${window.t('gender')}</strong> ${applicant.gender || 'N/A'} <br>
                            <div class="d-flex mt-2 gap-2">
                                <button class="btn btn-sm btn-success w-50" onclick="approveWorker('${job._id}', '${applicant._id}')">${window.t('acceptRequest')}</button>
                                <button class="btn btn-sm btn-danger w-50" onclick="rejectWorker('${job._id}', '${applicant._id}')">${window.t('rejectRequest')}</button>
                            </div>
                        </div>
                    `;
                });
                workerInfo += `</div>`;
            }

            if (statusLower === 'assigned') {
                actionButtons = `<button class="btn btn-sm btn-success mt-3 w-100" onclick="markJobCompleted('${job._id}')">${window.t('markCompleted') || 'Mark Completed'}</button>`;
            } else if (statusLower === 'completed') {
                const totalWage = job.wage * (job.assignedWorkers ? job.assignedWorkers.length : 1);
                actionButtons = `<button class="btn btn-sm btn-warning mt-3 w-100 fw-bold text-dark" onclick="payWorker('${job._id}', '${job.title}', ${totalWage})">${window.t('payRazorpay', {amount: totalWage}) || 'Pay via Razorpay'}</button>`;
            }
            
            // Only allow employer to delete job if it's not completed/paid
            if (statusLower !== 'completed' && statusLower !== 'paid') {
                actionButtons += `<button class="btn btn-sm btn-outline-danger mt-2 w-100 fw-bold" onclick="deleteJob('${job._id}')">${window.t('deleteJob') || 'Delete Job'}</button>`;
            }

            html += `
                <div class="card mb-3 shadow-sm border-0 border-start border-4 border-primary">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <h5 class="card-title text-primary mb-0">${job.title}</h5>
                            <span class="badge ${badgeClass}">${statusText}</span>
                        </div>
                        <p class="card-text text-muted mb-3">${job.description}</p>
                        <div class="row text-sm mb-2">
                            <div class="col-md-6 mb-2"><strong>${window.t('location')}</strong> ${job.location}</div>
                            <div class="col-md-6 mb-2"><strong>${window.t('wage')}</strong>${job.wage}</div>
                            <div class="col-md-6 mb-2"><strong>${window.t('date')}</strong> ${jobDate}</div>
                            <div class="col-md-6 mb-2"><strong>Work Type:</strong> ${job.workType || 'Field job'}</div>
                            <div class="col-md-6 mb-2"><strong>Vacancies:</strong> ${job.vacancies || 1}</div>
                            <div class="col-md-6 mb-2"><strong>Gender Req:</strong> ${job.preferredGender || 'Any'}</div>
                            <div class="col-md-6 mb-2"><strong>Age Req:</strong> ${job.preferredAge || 'Any'}</div>
                            <div class="col-md-6 mb-2"><strong>Exp Req:</strong> ${job.requiredExperience ? job.requiredExperience + ' Yrs' : 'None'}</div>
                            <div class="col-md-6 mb-2"><strong>Qual Req:</strong> ${job.requiredQualification || 'None'}</div>
                        </div>
                        ${workerInfo}
                        ${actionButtons}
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

// Function to mark a job as completed
async function markJobCompleted(jobId) {
    if (!confirm('Are you sure you want to mark this job as completed?')) return;

    try {
        await apiFetch(`/jobs/${jobId}/complete`, 'PUT');
        alert('Job marked as completed!');
        loadEmployerJobs(); // Refresh the list
    } catch (error) {
        alert('Failed to complete job: ' + error.message);
    }
}

// Function to approve a worker's request
async function approveWorker(jobId, workerId) {
    try {
        await apiFetch(`/jobs/${jobId}/approve/${workerId}`, 'PUT');
        alert('Worker application approved!');
        loadEmployerJobs();
    } catch (error) {
        alert('Failed to approve worker: ' + error.message);
    }
}

// Function to reject a worker's request
async function rejectWorker(jobId, workerId) {
    if (!confirm('Are you sure you want to reject this worker?')) return;
    try {
        await apiFetch(`/jobs/${jobId}/reject/${workerId}`, 'PUT');
        alert('Worker rejected. Job is open again.');
        loadEmployerJobs();
    } catch (error) {
        alert('Failed to reject worker: ' + error.message);
    }
}

// Function to delete a job
async function deleteJob(jobId) {
    if (!confirm('Are you sure you want to delete this job?')) return;

    try {
        await apiFetch(`/jobs/${jobId}`, 'DELETE');
        alert('Job deleted successfully!');
        loadEmployerJobs(); // Refresh the list
    } catch (error) {
        alert('Failed to delete job: ' + error.message);
    }
}

// Function to initiate Razorpay checkout
function payWorker(jobId, jobTitle, wage) {
    // Razorpay Configuration
    var options = {
        "key": "rzp_test_RaNi4b2fzG2SRr", // Dummy test key (like in the Farm Care example)
        "amount": wage * 100, // Razorpay takes amount in Paise
        "currency": "INR",
        "name": "Daily Wage System",
        "description": "Payment for " + jobTitle,
        "image": "https://cdn-icons-png.flaticon.com/512/3081/3081986.png",
        "handler": async function (response) {
            // This handler runs only if Razorpay payment is successful
            try {
                // Call our backend API to save the payment record
                const result = await apiFetch('/payments', 'POST', {
                    jobId: jobId,
                    mode: 'Razorpay - ' + response.razorpay_payment_id
                });
                
                alert('Payment successful! Record saved.');
                loadEmployerJobs(); // Refresh job list (status will be Paid)
            } catch (error) {
                alert('Payment recorded, but saving to database failed: ' + error.message);
            }
        },
        "theme": {
            "color": "#0d6efd" // primary blue
        }
    };

    var rzp1 = new Razorpay(options);
    rzp1.on('payment.failed', function (response){
        alert("Payment Failed: " + response.error.description);
    });
    rzp1.open();
}