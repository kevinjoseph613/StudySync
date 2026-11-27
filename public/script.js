
/*TUTOR SEARCH*/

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

            const requestButton = document.createElement("button");
            requestButton.type = "button";
            requestButton.textContent = "Request Session";

            requestButton.addEventListener("click", function() {
                document.getElementById("requestTutorName").value = tutor.name || "";
                document.getElementById("requestSubject").value = tutor.subject || "";

                showDashboardSection(
                    "studentDashboard",
                    "requestSessionSection"
                );
            });

            tutorCard.appendChild(name);
            tutorCard.appendChild(subject);
            tutorCard.appendChild(requestButton);

            tutorList.appendChild(tutorCard);
        });

    } catch (error) {
        tutorList.innerHTML =
            "<p>Unable to load tutors. Please try again later.</p>";

        console.error("Error searching for tutors:", error);
    }
}


/* REGISTRATION */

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


/* LOGIN */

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

        if (!response.ok) {
            message.textContent = result.error || result.message || "Login failed.";
            return;
        }

        // Determine the user's role returned by the backend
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


/* SCREEN NAVIGATION */

function showScreen(screenId) {

    const screens = [
        "welcomeScreen",
        "authScreen",
        "studentDashboard",
        "tutorDashboard"
    ];

    // Hide all main screens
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

    // Show the requested screen
    selectedScreen.hidden = false;

    // Reset student dashboard to its home menu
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

    // Reset tutor dashboard to its home menu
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

/* DASHBOARD SECTION NAVIGATION */

function showDashboardSection(dashboardId, sectionId) {

    const dashboard = document.getElementById(dashboardId);

    if (!dashboard) {
        console.error("Dashboard not found:", dashboardId);
        return;
    }

    // Find the dashboard's home menu
    const home = dashboard.querySelector('[id$="HomeSection"]');

    // Find all sections inside this dashboard
    const sections = dashboard.querySelectorAll("section");

    // Hide all dashboard sections
    sections.forEach(function(section) {
        section.hidden = true;
    });

    // Hide the home menu
    if (home) {
        home.hidden = true;
    }

    // If sectionId is null, return to the dashboard menu
    if (sectionId === null) {
        if (home) {
            home.hidden = false;
        }
        return;
    }

    // Show the selected section
    const selectedSection = document.getElementById(sectionId);

    if (selectedSection && dashboard.contains(selectedSection)) {
        selectedSection.hidden = false;
    } else {
        console.error("Dashboard section not found:", sectionId);
    }
}
