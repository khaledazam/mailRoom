const express = require('express')
const path = require('path')
const http = require('http')
const socketio = require('socket.io')
const formatMessage = require('./utils/message.cjs')
const {userJoin, getCurrentUser, userLeave, getRoomUsers} = require('./utils/users.cjs')

const app = express()
const server = http.createServer(app)
const io = socketio(server)

const PORT = process.env.PORT || 3000
const botName = 'ChatBot'

// object لتخزين اليوزرز
const users = {}

app.use(express.static(path.join(__dirname, 'public')))

// لما يحصل اتصال جديد
io.on('connection', socket => {

    // user join room
    socket.on('joinRoom', ({ username, room }) => {
        const user = userJoin(socket.id, username, room)
        socket.join(room) // انضم للغرفة
        // خزّن اليوزر بالـ socket.id
        users[socket.id] = { username, room }

        // رسالة ترحيب للي دخل
        socket.emit('message', formatMessage(botName, `Welcome to ${room}`))

        // رسالة للآخرين إن في يوزر دخل
        socket.broadcast.to(user.room).emit(
            'message',
            formatMessage(botName, `${username} has joined the chat`)
        )
        io.to(user.room).emit('roomUsers', {
            room: user.room,
            users: getRoomUsers(user.room)
        })
    })

    // استقبال رسالة شات من يوزر
    socket.on('chatMessage', msg => {
        const user = users[socket.id]
        if (user) {
            io.emit('message', formatMessage(user.username, msg))
        }
    })

    // disconnect
    socket.on('disconnect', () => {
        const user = users[socket.id]
        if (user) {
            io.emit(
                'message',
                formatMessage(botName, `${user.username} has left the chat`)
            )
            delete users[socket.id] // مسحه بعد الخروج
        }
    })
})

server.listen(PORT, () =>
    console.log(`Server running on http://localhost:${PORT}`)
)
