require('dotenv').config();

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(
    path.join(__dirname, 'public')
));

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        project: 'New Year 2027'
    });
});

app.get('/gifts/create', (req, res) => {
    res.sendFile(
        path.join(__dirname, 'public', 'workshop.html')
    );
});

app.get('/users', (req, res) => {
    res.sendFile(
        path.join(__dirname, 'public', 'participants.html')
    );
});

app.get('/gifts', (req, res) => {
    res.sendFile(
        path.join(__dirname, 'public', 'collection.html')
    );
});

const authPages = {
    '/login': 'login.html',
    '/register': 'register.html',
    '/profile': 'profile.html'
};

Object.entries(authPages).forEach(([route, file]) => {
    app.get(route, (req, res) => {
        res.sendFile(
            path.join(__dirname, 'public', file)
        );
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
