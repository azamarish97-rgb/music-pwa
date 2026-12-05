

import { io } from "socket.io-client";

import API_URL from "../api/api";

export const socket = io(API_URL, {
    autoConnect: false,
    transports: ["websocket", "polling"],
});

export function connectSocket(token) {
    if (!token) {
        console.error("Music Dice: JWT token missing");
        return;
    }

    socket.auth = {
        token,
    };

    if (!socket.connected) {
        socket.connect();
    }
}
