import http from "http";
import path from "path";

import express from "express";
import { Server } from "socket.io";

import { publisher, subscriber, redis } from "./redis-connection.js";

const CHECKBOX_SIZE = 100;
const CHECKBOX_STATE_KEY = "checkbox_state";

//implement rate limit --> this is implemented on server side, so user can still send multiple req on different sever

// const rateLimitHash = new Map();   //Move this to redid

async function main() {
    const PORT = process.env.PORT || 8000;

    const app = express();
    app.use(express.static(path.resolve("./public")));

    const server = http.createServer(app);

    const io = new Server();
    io.attach(server);

    await subscriber.subscribe("internal-server: CheckBox: Change");
    subscriber.on("message", (channel, data) => {
        if (channel === "internal-server: CheckBox: Change") {
            console.log("Redis message Recieved", { channel, data });
            const { index, checked } = JSON.parse(data);

            io.emit("server: CheckBox: Change", { index, checked });
        }
    });

    //socket IO handlers
    io.on("connection", (socket) => {
        console.log("socket connected", { id: socket.id });

        socket.on("disconnect", () => {
        console.log("Socket disconnected:", socket.id);
    });

        socket.on("client: CheckBox: Change", async (data) => {
            console.log(`[Socket:${socket.id}]:'client: CheckBox: Change'`, data);
            // io.emit('server: CheckBox: Change', data);
            // state.CheckBoxes[data.index] = data.checked;

            const key = `rate-limit:${socket.id}`;
            const lastOperationTime = await redis.get(key);
            if (lastOperationTime) {
                const timePassed = Date.now() - lastOperationTime;
                if (timePassed < 2 * 1000) {
                    socket.emit("server:error", {
                        error: 'Too many requests, Please wait!',
                        index: data.index,
                        previousState: data.previousState
                    });
                    return;
                }
            }

            await redis.set(key, Date.now());   

            //first set the data in redis
            const existingState = await redis.get(CHECKBOX_STATE_KEY);
            let remoteData;
            if (existingState) {
                remoteData = JSON.parse(existingState);
            } else {
                remoteData = new Array(CHECKBOX_SIZE).fill(false);
            }

            remoteData[data.index] = data.checked;
            await redis.set(CHECKBOX_STATE_KEY, JSON.stringify(remoteData)); //save the current state of the game

            //now instead of emitting the data to the user i want to publish it to the redis --> announce to all the browsers
            await publisher.publish(
                "internal-server: CheckBox: Change",
                JSON.stringify(data),
            );
        });
    });

    //express handlers
    app.get("/health", (req, res) => {
        return res.json({
            message: "Server is healthy",
            healthy: true,
        });
    });

    app.get("/checkboxes", async (req, res) => {
        const existingState = await redis.get(CHECKBOX_STATE_KEY);
        if (existingState) {
            const remoteData = JSON.parse(existingState);
            return res.json({ CheckBoxes: remoteData });
        } else {
            return res.json({ CheckBoxes: new Array(CHECKBOX_SIZE).fill(false) });
        }
    });

    server.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

main();
