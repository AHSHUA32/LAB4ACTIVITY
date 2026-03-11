const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = 3000;
const SECRET_KEY = 'joshuagianne'; //IN PRODUCTION, USE ENVIRONMENT VARIABLES!

//ENABLE CORS FOR FRONTEND (e.g., Live Server on prot 5500)

app.use(cors({
    origin:['http://127.0.0.1:5500', 'http://localhost:5500'] // ADJUST BASED ON YOUR FRONTEND URL
}));

//MIDDLEWARE TO PARSE JSON

app.use(express.json());

// IN MEMORY "DATABASE" (REPLACE WITH MONGODB LATER)
let users = [
    {id: 1, username: 'admin', password: '$2a$10$...', role:'admin'},// pre-hashed
    {id: 2, username: 'alice', password: '$2a$10$...', role:'user'}
];

//HELPER: HASH PASSWORD (RUN ONCE TO GENERATE HASHES)
//consle.log(bcrypt.hashSync('admin1230', 10)); // Use this to generate real hashes
//Pre-hash known passwords for demo

if(!users[0].password.include('$2a$')){
    users[0].password = bcrypt.hashSync('admin123', 10);
    users[1].password = bcrypt.hashSync('user123', 10);

}

// AUTH ROUTES
//POST /api/register

app.post('/api/register', async (req, res) => {
    const { username, password, role = 'user'} = req.body;

    if(!username || !password){
        return res.status(400).json({error: 'Username and password required'});
    }

    //Check if user exists
    const existing = users.find(u => u.username === username);
    if (existing){
        return res.status(409).json({error: 'User already exists'});
    }

    //Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
        id:username.length +1,
        username,
        password: hashedPassword,
        role //Note: In real apps, role should NOT be set by client!
    };

    users.push(newUser);
    res.status(201).json({ message: 'User registered', username, role});
});

// POST /api/login

app.post('/api/login', async(req,res) =>{
    const {username, password} = req.body;

    const user = users.find(u => u.username === username);
    if (!user || !await bcrypt.compare(password, user.password)){
        return res.status(401).json({error: 'Invalid credentials'});
    }

    //Generate JWT token
    const token = jwt.sign(
        {id: user.id, username: user.username, role: user.role},
        SECRET_KEY,
        {expiresIn: '1m'}

    );

    res.json({ token, user: { username: user.username, role: user.role}});
});

//PROTECTED ROUTE: GET USER PROFILE
app.get('/api/profile', authenticateToken, (req,res) => {
    res.json({ user: req.user});
});

//ROLE-BASED PROTECTED ROUTE: ADMIN-ONLY
app.get('/api/admin/dashboard', authenticateToken, authorizeRole('admin'), (req, res) => {
    res.json({ message: 'Welcome to admin dashboard!', data: 'Secret admin info'});
});

//PUBLIC ROUTE: Guest content
app.get('/api/content/guest', (req,res) => {
    res.json({message: 'Public content for all visitors' });
});

//MIDDLEWARE

//Token authentication
function authenticateToken(req, res, next){
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split('')[1];// Bearer TOKEN

    if(!token){
        return res.status(401).json ({error: 'Access token required'});
    }

    jwt.verify(token, SECRET_KEY, (err,user) =>{
        if(err) return res.status(403).json({error: 'Invalid or expired token'});
        req.user = user;
        next();
    });

}

//Role Authorization
function authorizeRole(role){
    return (req, res, next) =>{
        if (req.user.role !== role){
            return res.status(403).json({ error: 'Access denied: insufficient permissions'});
        }

        next();
    };
}

//Start Server
app.listen(PORT, () => {
    console.log('Backend running on http://localhost:${')
})