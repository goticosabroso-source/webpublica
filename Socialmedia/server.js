const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const JSONDB = require('./jsondb');

const app = express();
const PORT = process.env.PORT || 3000;
const db = new JSONDB('database.json');

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('./')); // Serve frontend

// --- Auth Endpoints ---

app.post('/api/register', async (req, res) => {
    const { name, email, password, avatar } = req.body;
    const users = await db.getUsers();
    
    if (users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'User already exists' });
    }
    
    const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        handle: '@' + name.toLowerCase().replace(/\s+/g, '_'),
        avatar: avatar || '',
        bio: '',
        followers: [],
        following: []
    };

    await db.addUser(newUser);
    res.json(newUser);
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const users = await db.getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    res.json(user);
});

app.put('/api/users/:id', async (req, res) => {
    const { name, bio, avatar, frameColor } = req.body;
    await db.updateUser(req.params.id, { name, bio, avatar, frameColor });
    res.json({ message: 'Profile updated' });
});

// --- Posts Endpoints ---

app.get('/api/posts', async (req, res) => {
    const posts = await db.getPosts();
    res.json(posts);
});

app.post('/api/posts', async (req, res) => {
    const { userId, userName, userAvatar, content, image } = req.body;
    const newPost = {
        id: Date.now(),
        userId,
        userName,
        userAvatar,
        content,
        image,
        likes: 0,
        likedBy: [],
        time: "Just now"
    };
    await db.addPost(newPost);
    res.json(newPost);
});

app.post('/api/posts/:id/like', async (req, res) => {
    const { userId } = req.body;
    await db.likePost(req.params.id, userId);
    res.json({ success: true });
});

app.get('/api/users/suggest', async (req, res) => {
    const users = await db.getUsers();
    res.json(users.slice(0, 3));
});

app.listen(PORT, () => {
    console.log(`Backend server (JSON DB) running on http://localhost:${PORT}`);
});
