const API_URL = "http://127.0.0.1:8000";

const jobForm = document.getElementById("jobForm");

async function loadApplications() {
    try {
        const response = await fetch(`${API_URL}/applications`);
        const applications = await response.json();

        displayApplications(applications);
        loadStats();
    } catch (error) {
        document.getElementById("applicationsList").textContent =
            "Unable to connect to server. Please start the backend.";
    }
}

function displayApplications(applications) {
    const container = document.getElementById("applicationsList");

    const searchText = document.getElementById("searchInput").value.toLowerCase();
    const selectedStatus = document.getElementById("filterStatus").value;

    const filtered = applications.filter(job => {
        const matchesSearch =
            job.company.toLowerCase().includes(searchText) ||
            job.role.toLowerCase().includes(searchText);

        const matchesStatus =
            selectedStatus === "All" || job.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    if (filtered.length === 0) {
        container.innerHTML = "<p>No matching applications found.</p>";
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Company</th>
                    <th>Role</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    filtered.forEach(job => {
        html += `
            <tr>
                <td>${escapeHTML(job.company)}</td>
                <td>${escapeHTML(job.role)}</td>
                <td>${escapeHTML(job.application_date)}</td>
                <td>${escapeHTML(job.status)}</td>
                <td>
                    <button class="action-btn"
                        onclick="editApplication(${job.id})">Edit</button>
                    <button class="action-btn delete-btn"
                        onclick="deleteApplication(${job.id})">Delete</button>
                </td>
            </tr>
        `;
    });

    html += "</tbody></table>";
    container.innerHTML = html;
}



function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

async function loadStats() {
    const response = await fetch(`${API_URL}/stats`);
    const stats = await response.json();
    const counts = stats.status_counts;

    document.getElementById("totalApplications").textContent =
        stats.total_applications;

    document.getElementById("appliedCount").textContent =
        counts.Applied || 0;

    document.getElementById("interviewCount").textContent =
        counts.Interview || 0;

    document.getElementById("selectedCount").textContent =
        counts.Selected || 0;
}



async function deleteApplication(id) {
    if (!confirm("Are you sure you want to delete this application?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/applications/${id}`, {
            method: "DELETE"
        });

        if (response.ok) {
            alert("Application deleted!");
            loadApplications();
        } else {
            alert("Could not delete application.");
        }
    } catch (error) {
        alert(error.message);
    }
}

jobForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const job = {
        company: document.getElementById("company").value,
        role: document.getElementById("role").value,
        application_date: document.getElementById("applicationDate").value,
        status: document.getElementById("status").value,
        notes: document.getElementById("notes").value
    };

    const editId = jobForm.dataset.editId;

    const url = editId
        ? `${API_URL}/applications/${editId}`
        : `${API_URL}/applications`;

    const method = editId ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(job)
        });

        if (!response.ok) {
            throw new Error("Unable to save application");
        }

        alert(editId ? "Application updated successfully!" :
            "Application added successfully!");

        jobForm.reset();
        delete jobForm.dataset.editId;

        jobForm.querySelector("button[type='submit']").textContent =
            "Add Application";

        loadApplications();

    } catch (error) {
        alert(error.message);
    }
});
    alert("Could not delete application.");
    

async function editApplication(id) {
    const response = await fetch(`${API_URL}/applications`);
    const applications = await response.json();
    const job = applications.find(item => item.id === id);

    if (!job) return;

    document.getElementById("company").value = job.company;
    document.getElementById("role").value = job.role;
    document.getElementById("applicationDate").value = job.application_date;
    document.getElementById("status").value = job.status;
    document.getElementById("notes").value = job.notes || "";

    jobForm.dataset.editId = id;
    jobForm.querySelector("button[type='submit']").textContent = "Update Application";
}
document.getElementById("searchInput").addEventListener("input", loadApplications);
document.getElementById("filterStatus").addEventListener("change", loadApplications);
loadApplications();
