let currentUserId = null;

/*Tutor Search*/

async function searchTutors() {
    const search = document.getElementById("subjectSearch").value.trim();
    const tutorList = document.getElementById("tutorList");

    tutorList.innerHTML = "<p>Searching for tutors...</p>";

    try {
        const response = await fetch(
            `/api/tutors?subject=${encodeURIComponent(search)}`
        );

        if (!response.ok) {
            throw new Error("Tutor search request failed.");
        }

        const tutors = await response.json();

        tutorList.innerHTML = "";

        if (!Array.isArray(tutors) || tutors.length === 0) {
            tutorList.innerHTML = "<p>No tutors found for that subject.</p>";
            return;
        }

        tutors.forEach(function(tutor) {
            const tutorCard = document.createElement("div");
            tutorCard.className = "tutor";

            const name = document.createElement("h4");
            name.textContent = tutor.name;

            const subject = document.createElement("p");
            subject.textContent = "Subject: " + tutor.subject;

            const biography = document.createElement("p");
            biography.textContent = "Biography: " + (tutor.biography || "Not provided");

            const experience = document.createElement("p");
            experience.textContent = "Experience: " + (tutor.experience || "Not provided");

            const requestButton = document.createElement("button");
            requestButton.type = "button";
            requestButton.textContent = "Request Session";
            requestButton.addEventListener("click", function() {

                document.getElementById("requestTutorName").value = tutor.name || "";
                document.getElementById("sessionRequestForm").dataset.tutorId = tutor.id;
                
                const subjectSelect = document.getElementById("requestSubject");
                subjectSelect.innerHTML = '<option value="">Select a subject</option>';
                (tutor.subject || "").split(",").forEach(function(subject) {
                const option = document.createElement("option");

               option.value = subject.trim();
               option.textContent = subject.trim();

                subjectSelect.appendChild(option);

                });

                showDashboardSection(
                    "studentDashboard",
                    "requestSessionSection"
                );
                loadSelectedTutorAvailability(tutor.id);
            });

            tutorCard.appendChild(name);
            tutorCard.appendChild(subject);
            tutorCard.appendChild(biography);
            tutorCard.appendChild(experience);
            tutorCard.appendChild(requestButton);
            tutorList.appendChild(tutorCard);
        });

    } catch (error) {
        tutorList.innerHTML =
            "<p>Unable to load tutors. Please try again later.</p>";

        console.error("Error searching for tutors:", error);
    }
}

/* Registration */

const registrationForm = document.getElementById("registrationForm");

registrationForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const role = document.getElementById("role").value;

    const message = document.getElementById("registrationMessage");

    message.textContent = "Creating account...";

    try {
        const response = await fetch("/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                email: email,
                password: password,
                role: role
            })
        });

        const result = await response.json();

        if (response.ok) {
            message.textContent = result.message || "Account created successfully!";
            registrationForm.reset();
        } else {
            message.textContent = result.error || result.message || "Registration failed.";
        }

    } catch (error) {
        message.textContent = "Unable to connect to the server.";
        console.error("Registration error:", error);
    }
});


/* Login */

const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const message = document.getElementById("loginMessage");

    message.textContent = "Logging in...";

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const result = await response.json();
        currentUserId = result.userId || null;

        if (!response.ok) {
            message.textContent = result.error || result.message || "Login failed.";
            return;
        }

        // User role determined by backend
        const role = result.role || (result.user && result.user.role);

        loginForm.reset();
        message.textContent = "";

        if (role === "student") {
            showScreen("studentDashboard");
        } else if (role === "tutor") {
            showScreen("tutorDashboard");
        } else {
            message.textContent = "Login succeeded, but the account role was not returned.";
        }

    } catch (error) {
        message.textContent = "Unable to connect to the server.";
        console.error("Login error:", error);
    }
});


/* Screen Navigation */

function showScreen(screenId) {

    const screens = [
    "welcomeScreen",
    "registerScreen",
    "loginScreen",
    "studentDashboard",
    "tutorDashboard"
];

    screens.forEach(function(id) {
        const screen = document.getElementById(id);

        if (screen) {
            screen.hidden = true;
        }
    });

    const selectedScreen = document.getElementById(screenId);

    if (!selectedScreen) {
        console.error("Screen not found:", screenId);
        return;
    }

    selectedScreen.hidden = false;

    if (screenId === "studentDashboard") {

        const studentHome = document.getElementById("studentHomeSection");

        if (studentHome) {
            studentHome.hidden = false;
        }

        const studentSections = [
            "findTutorsSection",
            "requestSessionSection",
            "mySessionsSection"
        ];

        studentSections.forEach(function(id) {
            const section = document.getElementById(id);

            if (section) {
                section.hidden = true;
            }
        });
    }

    // Reset tutor dashboard back to home
    if (screenId === "tutorDashboard") {

        const tutorHome = document.getElementById("tutorHomeSection");

        if (tutorHome) {
            tutorHome.hidden = false;
        }

        const tutorSections = [
            "tutorProfileSection",
            "tutorAvailabilitySection",
            "incomingRequestsSection",
            "tutorSessionsSection"
        ];

        tutorSections.forEach(function(id) {
            const section = document.getElementById(id);

            if (section) {
                section.hidden = true;
            }
        });
    }
}

/* Dashboard Section Navigation */

function showDashboardSection(dashboardId, sectionId) {

    const dashboard = document.getElementById(dashboardId);

    if (!dashboard) {
        console.error("Dashboard not found:", dashboardId);
        return;
    }

    const home = dashboard.querySelector('[id$="HomeSection"]');

    const sections = dashboard.querySelectorAll("section");

    sections.forEach(function(section) {
        section.hidden = true;
    });

    if (home) {
        home.hidden = true;
    }

    if (sectionId === null) {
        if (home) {
            home.hidden = false;
        }
        return;
    }

    const selectedSection = document.getElementById(sectionId);

    if (selectedSection && dashboard.contains(selectedSection)) {
        selectedSection.hidden = false;
    } else {
        console.error("Dashboard section not found:", sectionId);
    }
}

/* Saving the tutor profile */

const tutorProfileForm = document.getElementById("tutorProfileForm");

tutorProfileForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const bio = document.getElementById("tutorBio").value;
    const subjects = document.getElementById("tutorSubjects").value;
    const experience = document.getElementById("tutorExperience").value;

    const message = document.getElementById("tutorProfileMessage");

    message.textContent = "Saving profile...";

    try {
        const response = await fetch("/api/tutor-profile", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                biography: bio,
                subjects: subjects,
                experience: experience
            })
        });

        const result = await response.json();

        if (response.ok) {
            message.textContent = result.message || "Profile saved successfully!";
        } else {
            message.textContent = result.error || "Unable to save profile.";
        }

    } catch (error) {
        message.textContent = "Unable to connect to the server.";
        console.error("Profile save error:", error);
    }
});

/* Loading the tutor profile */

async function loadTutorProfile() {
    if (!currentUserId) {
        return;
    }

    try {
        const response = await fetch(`/api/tutor-profile/${currentUserId}`);
        const result = await response.json();

        if (response.ok) {
            document.getElementById("tutorBio").value = result.biography || "";
            document.getElementById("tutorSubjects").value = result.subjects || "";
            document.getElementById("tutorExperience").value = result.experience || "";
        }

    } catch (error) {
        console.error("Error loading tutor profile:", error);
    }
}

/* Saving the tutor availability */

const availabilityForm = document.getElementById("availabilityForm");

availabilityForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const days = Array.from(
        document.querySelectorAll('input[name="days"]:checked')
    ).map(function(checkbox) {
        return checkbox.value;
    });

    const startTime = document.getElementById("availabilityStart").value;
    const endTime = document.getElementById("availabilityEnd").value;

    const message = document.getElementById("availabilityMessage");

    message.textContent = "Saving availability...";

    try {
        const response = await fetch("/api/availability", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                days: days,
                startTime: startTime,
                endTime: endTime
            })
        });

        const result = await response.json();

        if (response.ok) {
            message.textContent = result.message || "Availability saved!";
            loadAvailability();
        } else {
            message.textContent = result.error || "Unable to save availability.";
        }

    } catch (error) {
        message.textContent = "Unable to connect to the server.";
        console.error("Availability error:", error);
    }
});

/* Sending Session Requests */

const sessionRequestForm = document.getElementById("sessionRequestForm");

sessionRequestForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const tutorName = document.getElementById("requestTutorName").value;
    const subject = document.getElementById("requestSubject").value;
    const date = document.getElementById("requestDate").value;
    const time = document.getElementById("requestTime").value;
    const message = document.getElementById("requestMessage").value;

    const statusMessage = document.getElementById("sessionRequestMessage");

    statusMessage.textContent = "Sending request...";

    try {
        const response = await fetch("/api/session-requests", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
           body: JSON.stringify({
           tutorId: document.getElementById("sessionRequestForm").dataset.tutorId,
           subject: subject,
           date: date,
           time: time,
           message: message
})
        });

        const result = await response.json();

        if (response.ok) {
            statusMessage.textContent = result.message || "Session request sent!";
            sessionRequestForm.reset();
        } else {
            statusMessage.textContent = result.error || "Unable to send request.";
        }

    } catch (error) {
        statusMessage.textContent = "Unable to connect to the server.";
        console.error("Session request error:", error);
    }
});

/* Loading Incoming Requests */

async function loadIncomingRequests() {

    const container = document.getElementById("incomingRequests");

    container.innerHTML = "<p>Loading requests...</p>";

    try {
        const response = await fetch("/api/session-requests");
        const requests = await response.json();

        container.innerHTML = "";

        if (requests.length === 0) {
            container.innerHTML = "<p>No incoming session requests.</p>";
            return;
        }

        requests.forEach(function(request) {

            const card = document.createElement("div");
            card.className = "requestCard";

            card.innerHTML = `
                <h3>${request.subject}</h3>
                <p><strong>Student:</strong> ${request.studentName}</p>
                <p><strong>Date:</strong> ${request.requested_date}</p>
                <p><strong>Time:</strong> ${request.requested_time}</p>
                <p><strong>Message:</strong> ${request.message || "No message provided."}</p>
                <span class="sessionStatus ${request.status}">${request.status.charAt(0).toUpperCase() + request.status.slice(1)}</span>
            `;
            if (request.status === "pending") {

            // Accept button
            const acceptButton = document.createElement("button");
            acceptButton.textContent = "Accept";
            acceptButton.className = "acceptButton";

            // Decline button
            const declineButton = document.createElement("button");
            declineButton.textContent = "Decline";
            declineButton.className = "declineButton";


        acceptButton.addEventListener("click", async function() {

    const response = await fetch(`/api/session-requests/${request.id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ status: "accepted" })
    });

    const result = await response.json();

    if (!response.ok) {
        alert(result.error);
        return;
    }

    loadIncomingRequests();
});

    // Decline request when clicked
    declineButton.addEventListener("click", async function() {

    const response = await fetch(`/api/session-requests/${request.id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ status: "declined" })
    });

    const result = await response.json();

    if (!response.ok) {
        alert(result.error);
        return;
    }

    loadIncomingRequests();
});
            // Adding buttons to the card
            const buttonContainer = document.createElement("div");
            buttonContainer.appendChild(acceptButton);
            buttonContainer.appendChild(declineButton);

    card.appendChild(buttonContainer);
            }
    // Add card to the page
    container.appendChild(card);
        });

    } catch (error) {
        container.innerHTML = "<p>Unable to load requests.</p>";
        console.error("Error loading requests:", error);
    }
}

/* Loading Student MySessions */

async function loadMySessions() {

    const container = document.getElementById("mySessions");

    container.innerHTML = "<p>Loading sessions...</p>";

    try {
        const response = await fetch("/api/session-requests");
        const sessions = await response.json();

        container.innerHTML = "";

        if (sessions.length === 0) {
            container.innerHTML = "<p>You have no tutoring sessions yet.</p>";
            return;
        }

        sessions.forEach(function(session) {

            const card = document.createElement("div");
            card.className = "sessionCard";

            card.innerHTML = `
                <h3>${session.subject}</h3>
                <p><strong>Tutor:</strong> ${session.tutorName}</p>
                <p><strong>Date:</strong> ${session.requested_date}</p>
                <p><strong>Time:</strong> ${session.requested_time}</p>
                <p><strong>Status:</strong>
                    <span class="sessionStatus ${session.status}">
                        ${session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                    </span>
                </p>
            `;

            container.appendChild(card);
        });

    } catch (error) {
        container.innerHTML = "<p>Unable to load your sessions.</p>";
        console.error("Error loading sessions:", error);
    }
}

/* Loading Tutor Sessions */
async function loadTutorSessions() {

    const container = document.getElementById("tutorSessions");

    container.innerHTML = "<p>Loading sessions...</p>";

    try {
        const response = await fetch("/api/session-requests");
        const sessions = await response.json();

        container.innerHTML = "";

        const acceptedSessions = sessions.filter(function(session) {
            return session.status === "accepted" ||
                   session.status === "completed";
        });

        if (acceptedSessions.length === 0) {
            container.innerHTML = "<p>You have no accepted tutoring sessions.</p>";
            return;
        }

        acceptedSessions.forEach(function(session) {

            const card = document.createElement("div");
            card.className = "sessionCard";

            card.innerHTML = `
                <h3>${session.subject}</h3>
                <p><strong>Student:</strong> ${session.studentName}</p>
                <p><strong>Date:</strong> ${session.requested_date}</p>
                <p><strong>Time:</strong> ${session.requested_time}</p>
                <p><strong>Status:</strong>
                    <span class="sessionStatus ${session.status}">
                        ${session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                    </span>
                </p>
            `;

            if (session.status === "accepted") {

                const completeButton = document.createElement("button");
                completeButton.textContent = "Mark as Completed";
                completeButton.className = "acceptButton";

                completeButton.addEventListener("click", async function() {

                    const response = await fetch(`/api/session-requests/${session.id}`, {
                        method: "PATCH",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ status: "completed" })
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        alert(result.error || "Unable to complete session.");
                        return;
                    }

                    loadTutorSessions();
                });

                card.appendChild(completeButton);
            }

            container.appendChild(card);
        });

    } catch (error) {
        container.innerHTML = "<p>Unable to load tutoring sessions.</p>";
        console.error("Error loading tutor sessions:", error);
    }
}

/* Loading Saved Availability */

async function loadAvailability() {

    const container = document.getElementById("savedAvailability");

    container.textContent = "Loading availability...";
    

    try {
        const response = await fetch(`/api/availability/${currentUserId}`);

        if (!response.ok) {
            throw new Error("Unable to retrieve availability.");
        }

        const slots = await response.json();
        container.innerHTML = "";

        if (slots.length === 0) {
            container.textContent = "No saved availability yet.";
            return;
        }

       slots.forEach(function(slot) {

    const entry = document.createElement("div");

    const details = document.createElement("p");

    details.textContent = `${slot.day_of_week}: ${formatTime(slot.start_time)} - ${formatTime(slot.end_time)}`;

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", async function() {

    const day = prompt("Enter available day:", slot.day_of_week);
    if (day === null) return;

    const startTime = prompt("Enter start time (HH:MM):", slot.start_time);
    if (startTime === null) return;

    const endTime = prompt("Enter end time (HH:MM):", slot.end_time);
    if (endTime === null) return;

    try {
        const response = await fetch(`/api/availability/${slot.id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                day: day,
                startTime: startTime,
                endTime: endTime
            })
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "Unable to update availability.");
            return;
        }

        loadAvailability();

    } catch (error) {
        alert("Unable to connect to the server.");
        console.error("Availability update error:", error);
    }
});

  const deleteButton = document.createElement("button");

deleteButton.type = "button";
deleteButton.textContent = "Delete";
deleteButton.className = "declineButton";

deleteButton.addEventListener("click", async function() {
    if (!confirm("Remove this availability slot?")) {
        return;
    }

    try {
        const response = await fetch(`/api/availability/${slot.id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "Unable to delete availability.");
            return;
        }

        loadAvailability();

    } catch (error) {
        alert("Unable to connect to the server.");
        console.error("Availability deletion error:", error);
    }
});

entry.appendChild(details);
entry.appendChild(editButton);
entry.appendChild(deleteButton);

container.appendChild(entry);

});
    } catch (error) {
        container.textContent = "Unable to load availability.";
        console.error("Availability error:", error);
    }
}

/* Loading Selected Tutor Availability */

async function loadSelectedTutorAvailability(tutorId) {

    const container = document.getElementById("selectedTutorAvailability");

    container.textContent = "Loading availability...";
    selectedTutorSlots = [];
    document.getElementById("requestDate").value = "";
    document.getElementById("requestTime").innerHTML =
    '<option value="">Select a date first</option>';


    try {
        const response = await fetch(`/api/availability/${tutorId}`);

        if (!response.ok) {
            throw new Error("Unable to retrieve availability.");
        }

        const slots = await response.json();
        selectedTutorSlots = slots;

        container.innerHTML = "";

        if (slots.length === 0) {
            container.textContent = "This tutor has no saved availability.";
            return;
        }

        slots.forEach(function(slot) {

            const entry = document.createElement("p");

            entry.textContent = `${slot.day_of_week}: ${formatTime(slot.start_time)} - ${formatTime(slot.end_time)}`;

            container.appendChild(entry);
        });

    } catch (error) {
        container.textContent = "Unable to load tutor availability.";
        console.error("Availability error:", error);
    }
}

/* Changing Format Time */

function formatTime(time) {
    const [hours, minutes] = time.split(":").map(Number);

    const period = hours >= 12 ? "PM" : "AM";
    const hour = hours % 12 || 12;

    return `${hour}:${String(minutes).padStart(2, "0")} ${period}`;
}

/* Updating the available times */

let selectedTutorSlots = [];

function updateAvailableTimes() {
    const date = document.getElementById("requestDate").value;
    const timeSelect = document.getElementById("requestTime");

    timeSelect.innerHTML = '<option value="">Select a time</option>';

    if (!date) return;

    const day = new Date(date + "T12:00:00")
        .toLocaleDateString("en-US", { weekday: "long" });

    const validTimes = new Set();

    selectedTutorSlots.forEach(function(slot) {

        if (slot.day_of_week !== day) return;

        const [sh, sm] = slot.start_time.split(":").map(Number);
        const [eh, em] = slot.end_time.split(":").map(Number);

        const start = sh * 60 + sm;
        const end = eh * 60 + em;

        for (let t = start; t + 60 <= end; t += 30) {

            const hours = String(Math.floor(t / 60)).padStart(2, "0");
            const minutes = String(t % 60).padStart(2, "0");

            validTimes.add(`${hours}:${minutes}`);
        }
    });

    if (validTimes.size === 0) {
        timeSelect.innerHTML = '<option value="">No available times</option>';
        return;
    }

    [...validTimes].sort().forEach(function(time) {

        const option = document.createElement("option");

        option.value = time;
        option.textContent = formatTime(time);

        timeSelect.appendChild(option);
    });
}

/* Logging out */


/* Logging out */

async function logout() {
    try {
        const response = await fetch("/api/logout", {
            method: "POST"
        });

        if (!response.ok) {
            alert("Unable to log out.");
            return;
        }

        currentUserId = null;

        document.getElementById("subjectSearch").value = "";
        document.getElementById("tutorList").innerHTML = "";

        sessionRequestForm.reset();
        delete sessionRequestForm.dataset.tutorId;
        document.getElementById("sessionRequestMessage").textContent = "";
        document.getElementById("selectedTutorAvailability").innerHTML = "";
        document.getElementById("requestTime").innerHTML =
            '<option value="">Select a date first</option>';
        selectedTutorSlots = [];

        document.getElementById("mySessions").innerHTML = "";
        document.getElementById("incomingRequests").innerHTML = "";
        document.getElementById("tutorSessions").innerHTML = "";
        document.getElementById("savedAvailability").innerHTML = "";

        tutorProfileForm.reset();
        availabilityForm.reset();
        
        showScreen("welcomeScreen");

    } catch (error) {
        alert("Unable to log out.");
        console.error("Logout error:", error);
    }
}
