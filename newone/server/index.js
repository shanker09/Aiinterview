import express from "express"
import http from "http"
import { Server } from "socket.io"
import dotenv from "dotenv"
import connectDb from "./config/connectDb.js"
import cookieParser from "cookie-parser"
dotenv.config()
import cors from "cors"
import authRouter from "./routes/auth.route.js"
import userRouter from "./routes/user.route.js"
import interviewRouter from "./routes/interview.route.js"
import paymentRouter from "./routes/payment.route.js"
import chatRouter from "./routes/chat.route.js"

const app = express()
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

app.use(express.json())
app.use(cookieParser())

app.use("/api/auth", authRouter)
app.use("/api/user", userRouter)
app.use("/api/interview", interviewRouter)
app.use("/api/payment", paymentRouter)
app.use("/api/chat", chatRouter)

const PORT = process.env.PORT || 6000
const httpServer = http.createServer(app)

const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
})

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id)

  socket.on("join-room", ({ roomId, userId }) => {
    socket.join(roomId)

    const clients = Array.from(io.sockets.adapter.rooms.get(roomId) || [])
    const otherClients = clients.filter((socketId) => socketId !== socket.id)

    // Let the joining client know who is already in the room
    socket.emit("all-users", { users: otherClients })

    // Notify existing clients that a new user joined
    socket.to(roomId).emit("user-joined", { socketId: socket.id })
  })

  socket.on("sending-signal", ({ userToSignal, callerId, signal }) => {
    io.to(userToSignal).emit("user-signal", { signal, callerId })
  })

  socket.on("returning-signal", ({ signal, callerId }) => {
    io.to(callerId).emit("receive-returned-signal", { signal, id: socket.id })
  })

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id)
    // Optionally notify rooms that this participant left
    socket.rooms.forEach((roomId) => {
      socket.to(roomId).emit("user-left", { socketId: socket.id })
    })
  })
})

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  connectDb()
})
