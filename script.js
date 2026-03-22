const STORAGE_KEY = "FULLSTACK_V6";
let currentUser = null;
let db = { accounts: [], departments: [], employees: [] };
const navUser = document.getElementById('navUser');
function getAuthHeader() {
  const token = sessionStorage.getItem('authToken');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
}

/* ================= STORAGE ================= */

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function load() {
  let data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    db = JSON.parse(data);
  } 

  // Check if admin exists; if not, add it. 
  // This ensures you never get locked out.
  let adminExists = db.accounts.find(a => a.email === "admin@gmail.com");
  
  if (!adminExists) {
    db.accounts.push({
      firstName: "Admin",
      lastName: "User",
      email: "admin@gmail.com",
      password: "admin123",
      role: "admin",
      verified: true
    });
    save();
  }

  // Ensure other properties exist to prevent crashes
  if (!db.departments) db.departments = [{ id: 1, name: "Engineering" }, { id: 2, name: "HR" }];
  if (!db.employees) db.employees = [];
}

/* ================= AUTH ================= */

function setAuth(auth, user = null) {
  currentUser = user;

  if (auth) {
    document.body.className = "authenticated";
    navUser.innerText = user.username || user.email; // 👈 backend sends username
    if (user.role === "admin") {
      document.body.classList.add("is-admin");
    }
  } else {
    document.body.className = "not-authenticated";
  }
}

/* ================= ROUTING ================= */

function navigate(hash) {
  location.hash = hash;
}

function route() {
  let hash = location.hash || "#/";
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));

  if (hash === "#/profile" && !currentUser) return navigate("#/login");

  if (["#/accounts", "#/departments", "#/employees"].includes(hash)) {
    if (!currentUser || currentUser.role !== "admin")
      return navigate("#/");
  }

  let id = hash.replace("#/", "") + "-page";
  let page = document.getElementById(id);
  if (page) page.classList.add("active");
  else document.getElementById("home-page").classList.add("active");

  if (hash === "#/profile") renderProfile();
  if (hash === "#/accounts") renderAccounts();
  if (hash === "#/departments") renderDepartments();
  if (hash === "#/employees") renderEmployees();
}

window.addEventListener("hashchange", route);

/* ================= REGISTER ================= */

registerForm.onsubmit = e => {
  e.preventDefault();

  if (regPassword.value.length < 6)
    return registerError.innerText = "Password must be at least 6 characters.";

  db.accounts.push({
    firstName: regFirst.value,
    lastName: regLast.value,
    email: regEmail.value,
    password: regPassword.value,
    role: "user",
    verified: false
  });

  localStorage.setItem("verifyEmail", regEmail.value);
  save();

  registerForm.reset();
  navigate("#/verify");
  verifyMessage.innerHTML = `Verification sent to <b>${regEmail.value}</b>`;
};

/* ================= VERIFY ================= */

simulateVerifyBtn.onclick = () => {
  let email = localStorage.getItem("verifyEmail");
  let user = db.accounts.find(a => a.email === email);
  if (user) user.verified = true;

  save();

  verifyMessage.innerHTML =
    "✅ Your email has been verified! You may now log in.";

  setTimeout(() => navigate("#/login"), 1500);
};

/* ================= LOGIN ================= */

loginForm.onsubmit = async (e) => {
  e.preventDefault();

  const username = loginEmail.value;     // still using your existing input fields
  const password = loginPassword.value;

  try {
    const response = await fetch('http://localhost:3000/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (response.ok) {
      // Save JWT token for future protected requests
      sessionStorage.setItem('authToken', data.token);

      // Pass the user object (has username + role) to your existing function
      setAuth(true, data.user);

      loginForm.reset();
      navigate('#/profile');
    } else {
      loginError.innerText = data.error || 'Invalid credentials.';
    }

  } catch (err) {
    loginError.innerText = 'Network error — is your backend running?';
  }
};

/* ================= LOGOUT ================= */

logoutBtn.onclick = () => {
  sessionStorage.removeItem('authToken'); // 👈 changed from localStorage
  setAuth(false);
  loginForm.reset();
  navigate("#/");
};

/* ================= PROFILE ================= */

function renderProfile() {
  if (currentUser.role === "admin") {
    profileContent.innerHTML = `
      <h4>Admin Dashboard</h4>
      <p>Welcome Admin. You can manage:</p>
      <ul>
        <li>Accounts</li>
        <li>Departments</li>
        <li>Employees</li>
      </ul>`;
  } else {
    profileContent.innerHTML = `
      <h4>User Dashboard</h4>
      <p>Welcome ${currentUser.username}!</p> <!-- 👈 changed from firstName -->
      <p>Your role: User</p>`;
  }
}

/* ================= ACCOUNTS (ADMIN ONLY) ================= */

function renderAccounts() {
  accountsTable.innerHTML = `
  <button class="btn btn-success mb-2" onclick="addAccount()">+ Add Account</button>
  <table class="table table-bordered">
  <tr><th>Name</th><th>Email</th><th>Role</th><th>Actions</th></tr>
  ${db.accounts.map((a,i)=>`
  <tr>
  <td>${a.firstName} ${a.lastName}</td>
  <td>${a.email}</td>
  <td>${a.role}</td>
  <td>
    <button class="btn btn-sm btn-danger" onclick="deleteAccount(${i})">Delete</button>
  </td>
  </tr>`).join("")}
  </table>`;
}

function addAccount() {
  let first = prompt("First Name:");
  let last = prompt("Last Name:");
  let email = prompt("Email:");
  let pass = prompt("Password:");
  let role = prompt("Role (admin/user):");

  if (!first || !email) return;

  db.accounts.push({
    firstName: first,
    lastName: last,
    email: email,
    password: pass,
    role: role === "admin" ? "admin" : "user",
    verified: true
  });

  save();
  renderAccounts();
}

function deleteAccount(index) {
  if (confirm("Delete account?")) {
    db.accounts.splice(index, 1);
    save();
    renderAccounts();
  }
}

/* ================= DEPARTMENTS ================= */

function renderDepartments() {
  departmentsTable.innerHTML = `
  <button class="btn btn-success mb-2" onclick="addDept()">+ Add Department</button>
  <table class="table table-bordered">
  <tr><th>Name</th><th>Actions</th></tr>
  ${db.departments.map(d=>`
  <tr>
  <td>${d.name}</td>
  <td>
    <button class="btn btn-warning btn-sm" onclick="editDept(${d.id})">Edit</button>
    <button class="btn btn-danger btn-sm" onclick="deleteDept(${d.id})">Delete</button>
  </td>
  </tr>`).join("")}
  </table>`;
}

function addDept() {
  let name = prompt("Department Name:");
  if (!name) return;

  db.departments.push({
    id: Date.now(),
    name
  });

  save();
  renderDepartments();
}

function editDept(id) {
  let dept = db.departments.find(d => d.id === id);
  let newName = prompt("New name:", dept.name);
  if (!newName) return;
  dept.name = newName;
  save();
  renderDepartments();
}

function deleteDept(id) {
  if (confirm("Delete department?")) {
    db.departments = db.departments.filter(d => d.id !== id);
    save();
    renderDepartments();
  }
}

/* ================= EMPLOYEES ================= */

function renderEmployees() {
  employeesTable.innerHTML = `
  <button class="btn btn-success mb-2" onclick="addEmp()">+ Add Employee</button>
  <table class="table table-bordered">
  <tr><th>Email</th><th>Position</th><th>Actions</th></tr>
  ${db.employees.map((e,i)=>`
  <tr>
  <td>${e.email}</td>
  <td>${e.position}</td>
  <td>
    <button class="btn btn-warning btn-sm" onclick="editEmp(${i})">Edit</button>
    <button class="btn btn-danger btn-sm" onclick="deleteEmp(${i})">Delete</button>
  </td>
  </tr>`).join("")}
  </table>`;
}

function addEmp() {
  let email = prompt("Employee Email:");
  let position = prompt("Position:");

  if (!email) return;

  db.employees.push({ email, position });
  save();
  renderEmployees();
}

function editEmp(index) {
  let emp = db.employees[index];
  let newPos = prompt("New Position:", emp.position);
  if (!newPos) return;
  emp.position = newPos;
  save();
  renderEmployees();
}

function deleteEmp(index) {
  if (confirm("Delete employee?")) {
    db.employees.splice(index, 1);
    save();
    renderEmployees();
  }
}

/* ================= INIT ================= */

function init() {
  load();
  const token = sessionStorage.getItem('authToken');

  if (token) {
    fetch('http://localhost:3000/api/profile', {
      headers: getAuthHeader()
    })
    .then(res => {
      if (res.ok) return res.json();
      // Token expired or invalid — clear it
      sessionStorage.removeItem('authToken');
      return null;
    })
    .then(data => {
      if (data && data.user) setAuth(true, data.user);
      route();
    })
    .catch(() => route());
  } else {
    route();
  }
}

init();

