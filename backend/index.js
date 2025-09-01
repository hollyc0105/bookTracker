import express, { json } from 'express'
import cors from "cors"
const app = express()
import { createConnection } from "mysql"

app.use(cors())
app.use(json())

const db = createConnection({
    host: "localhost",
    user: "root",
    password: "Lucky29115",
    database: "book_tracker_db"
})

db.connect(err => {
    if (err) {
        console.error('Error connecting to MySQL:', err)
        return
    }
    console.log('Connected to book_tracker_db')
})

app.get("/api/test", (req, res) => {
    res.json({message: "test"})
})

app.post("/api/add-user", (req,res) => {
    const {username, password} = req.body
    const squery = "INSERT INTO users (username,password) VALUES (?,?)"
    db.query(squery, [username, password], (err, result) => {
        if (err) throw err
        const userId = result.insertId
        db.query("INSERT INTO libraries (user_id, name) VALUES (?,?)", [userId, "Want to Read"], (err, result) => {
            if (err) throw err
        })
        db.query("INSERT INTO libraries (user_id, name) VALUES (?,?)", [userId, "Current Reads"], (err, result) => {
            if (err) throw err
        })
        db.query("INSERT INTO libraries (user_id, name) VALUES (?,?)", [userId, "Read"], (err, result) => {
            if (err) throw err
        })
        res.json(`${username} added`)
    })  
})

app.get("/api/get-userid", (req,res) => {
    const {username, password} = req.query
    const squery = "SELECT user_id FROM users WHERE username=? and password=?"
    db.query(squery, [username, password], (err, result) => {
        if (err) throw err
        res.json(result)
    })
})

app.post("/api/add-book", (req,res) => {
    const {title, author, cover, user} = req.body
    const squery = `INSERT INTO books (title, author, progress, cover, user_id) VALUES (?, ?, 0, ?, ?)`
    db.query(squery, [title, author, cover, user], (err, result) => {
        if (err) throw err
        res.json({message: `Book ${title} added successfully`})
    })
})

app.post("/api/update-progress", (req,res) => {
    const {title, progress, user} = req.body
    const squery = "UPDATE books SET progress = ? WHERE title = ? and user_id=?"
    db.query(squery, [progress, title, user], (err, result) => {
        if (err) throw err
        const squery2 = "SELECT book_id FROM books WHERE title = ? and user_id=?"
        db.query(squery2, [title, user], (err, results) => {
            if (err) throw err
            const bookId = results[0]?.book_id
            if (progress === "100") {
                const squery3 = "Select library_id FROM libraries WHERE name=? and user_id=?"
                db.query(squery3, ["Read", user], (err, result) => {
                    if (err) throw err
                    const libraryId = result[0].library_id
                    const squery4 = "UPDATE library_books SET library_id=? WHERE book_id=?"
                    db.query(squery4, [libraryId, bookId], (err,result) => {
                        if (err) throw err
                        res.json({message: "Progress updated and moved to read"})
                    })
                })
            } else {
                res.json({message: "Progress updated"})
            }
        })
    })
})

app.post("/api/add-to-library", (req,res) => {
    const {userId, title, libraryName} = req.body
    const squery = "SELECT book_id FROM books WHERE title = ? and user_id = ?"
    db.query(squery, [title, userId], (err, results) => {
        if (err) throw err
        const bookId = results[0].book_id
        console.log(bookId, userId, title, libraryName)
        const squery2 = "SELECT library_id FROM libraries WHERE name = ? and user_id = ?"
        db.query(squery2, [libraryName, userId], (err, results) => {
            if (err) throw err
            const libraryId = results[0].library_id
            const squery3 = "INSERT INTO library_books (library_id, book_id) VALUES (?,?)"
            db.query(squery3, [libraryId, bookId], (err, result) => {
                if (err) throw err
                res.json({message: `Book ${title} added to ${libraryName}`})
            })
        })
    })
})

app.get("/api/get-library-books", (req, res) => {
    const { libraryName, userId } = req.query
    const squery = "SELECT library_id FROM libraries WHERE name = ? and user_id = ?"
    db.query(squery, [libraryName, userId], (err, results) => {
        if (err) throw err
        if (results.length === 0) {
            return res.status(404).json({ error: "Library not found" })
        }
        const libraryId = results[0].library_id

        const squery2 = "SELECT * FROM books JOIN library_books ON books.book_id=library_books.book_id JOIN libraries ON library_books.library_id=libraries.library_id WHERE libraries.library_id=? and books.user_id=?"
        db.query(squery2, [libraryId, userId], (err, result) => {
            if (err) throw err
            res.json(result)
        })
    })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`Server running on port ${PORT}`))