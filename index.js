import http from 'http';
import path from 'path';

import express from 'express';
import { Server } from 'socket.io';

import { publisher, subscriber } from './redis-connection.js';

const CHECKBOX_SIZE = 100;

const state = {
    CheckBoxes: new Array(CHECKBOX_SIZE).fill(false)
};

async function main(){
    const PORT = process.env.PORT || 8000;

    const app = express();    
    app.use(express.static(path.resolve('./public')));

    const server = http.createServer(app);

    const io = new Server();
    io.attach(server);

    //socket IO handlers
    io.on('connection', (socket) => {
        console.log('socket connected', {id: socket.id});

        socket.on('client: CheckBox: Change', async (data) => {
            console.log(`[Socket:${socket.id}]:'client: CheckBox: Change'`, data);  
            // io.emit('server: CheckBox: Change', data);    
            // state.CheckBoxes[data.index] = data.checked;

            //now instead of emitting the data to the user i want to publish it to the redis
            await publisher.publish('internal-server: CheckBox: Change', JSON.stringify(data));
        });
    })

    //express handlers
    app.get('/health', (req, res) => {
        return res.json({
            message: "Server is healthy",
            healthy: true
        });
    });

    app.get('/checkboxes', (req, res) => {
        return res.json({ CheckBoxes: state.CheckBoxes})
    })


    server.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    })
}

main();