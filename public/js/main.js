const company = document.getElementById("company");
const position = document.getElementById("position");
const date = document.getElementById("date");
const link = document.getElementById("link");
const status1 = document.getElementById("status");
const addApplication = document.getElementById("addApplication");
const addBody = document.getElementById("addBody");
const sortStatus = document.getElementById("sortStatus");
const sortDate = document.getElementById("sortDate");
const statusStats = document.getElementById("statusStats");
const companyStats = document.getElementById("companyStats");

const apiUrl = "/api/applications";

let applications = []; // data from backend

const statusOrder = {// encode the status for ranking
    Offer: 1,
    Interviewing: 2,
    Applied: 3,
    Rejected: 4,
};

function escapeHTML(value) {//prevent user type in html codes
    return String(value).replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}

// send request, throw error if it fails
async function request(url, options) {
    const response = await fetch(url, options);

    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Fail:" + response.status);
    }

    return response;
}

// build the status dropdown in each row
function statusSelect(application) {
    const options = Object.keys(statusOrder).map(function (name) {
        const selected = name === application.status ? "selected" : "";
        return `<option ${selected}>${name}</option>`;
    }).join("");

    return `<select data-id="${application.id}">${options}</select>`;
}

function render() {
    if (addBody) {
        addBody.innerHTML = "";

        for (const application of applications) {
            const row = `
                <tr id="row${application.id}">
                    <td>${escapeHTML(application.company)}</td>
                    <td>${escapeHTML(application.position)}</td>
                    <td>${escapeHTML(application.appliedDate)}</td>
                    <td>${escapeHTML(application.link ?? "")}</td>
                    <td>${statusSelect(application)}</td>
                    <td><button type="button" id="deleteBtn${application.id}">delete</button></td>
                </tr>
            `;

            addBody.innerHTML += row;
        }
    }

    renderStats();
}


// Statistics

// count how many times each value appears
function countBy(key) {
    const counts = new Map();

    for (const application of applications) {
        const name = application[key];
        counts.set(name, (counts.get(name) || 0) + 1);
    }

    return counts;
}

// draw a simple bar chart
function drawChart(container, items) {
    if (!container) return;
    const total = applications.length;

    container.innerHTML = items.map(function ([name, count]) {
        const percent = total === 0 ? 0 : (count / total) * 100;

        return `
            <div>${escapeHTML(name)}: ${count} (${percent.toFixed(1)}%)</div>
            <div style="width: 300px; background: #ddd;">
                <div style="width: ${percent}%; height: 12px; background: steelblue;"></div>
            </div>
        `;
    }).join("");
}

function renderStats() {
    const statusCounts = countBy("status");
    const statusItems = Object.keys(statusOrder).map(name => [name, statusCounts.get(name) || 0]);
    drawChart(statusStats, statusItems);

    const companyItems = [...countBy("company")].sort((a, b) => b[1] - a[1]);
    drawChart(companyStats, companyItems);
}


// Load

async function loadApplications() {
    const response = await request(apiUrl);
    applications = await response.json();
    render();
}


// Add

addApplication?.addEventListener("click", async function () {
    const application = {
        company: company.value,
        position: position.value,
        appliedDate: date.value,
        link: link.value,
        status: status1.value
    };

    try {
        const response = await request(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(application)
        });

        applications.push(await response.json()); // new data with id
        render();

        company.value = "";
        position.value = "";
        date.value = "";
        link.value = "";
    } catch (err) {
        alert(err.message);
    }
});


// Delete

addBody?.addEventListener("click", async function (event) {
    const button = event.target.closest('button[id^="deleteBtn"]');

    if (button) {
        const number = Number(button.id.slice("deleteBtn".length));

        try {
            await request(`${apiUrl}/${number}`, { method: "DELETE" });

            applications = applications.filter(function (item) {
                return item.id !== number;
            });

            render();
        } catch (err) {
            alert(err.message);
        }
    }
});


// Update status

addBody?.addEventListener("change", async function (event) {
    const select = event.target.closest("select[data-id]");

    if (select) {
        const id = Number(select.dataset.id);

        try {
            const response = await request(`${apiUrl}/${id}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: select.value })
            });

            const updated = await response.json();
            applications = applications.map(item => item.id === id ? updated : item);
        } catch (err) {
            alert(err.message);
        }

        render(); // if failed, this restores the old status
    }
});


// Sort by status

sortStatus?.addEventListener("click", function () {
    applications.sort(function (a, b) {
        return statusOrder[a.status] - statusOrder[b.status];
    });

    render();
});


// Sort by date

sortDate?.addEventListener("click", function () {
    applications.sort(function (a, b) {
        return b.appliedDate.localeCompare(a.appliedDate);
    });

    render();
});


loadApplications().catch(err => alert(err.message));
