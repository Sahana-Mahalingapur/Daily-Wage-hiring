const http = require('http');

const data = JSON.stringify({
    email: 'mahalingapursahana@gmail.com',
    password: '1234'
});

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, (res) => {
    let chunks = [];
    res.on('data', (d) => chunks.push(d));
    res.on('end', () => {
        console.log('Status Base:', res.statusCode);
        console.log('Response:', Buffer.concat(chunks).toString());
    });
});

req.on('error', (error) => {
    console.error(error);
});

req.write(data);
req.end();
