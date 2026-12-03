import 'dotenv/config';
import express from 'express';
import mysql from 'mysql2/promise';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({extended:true}));

// same database as Lab 5, login is in the .env file
const pool = mysql.createPool({
   host: process.env.DB_HOST,
   user: process.env.DB_USER,
   password: process.env.DB_PWD,
   database: process.env.DB_NAME,
   connectionLimit: 10,
   waitForConnections: true
});

//routes
app.get('/', (req, res) => {
   res.render('index');
});

// ===== Authors =====

app.get('/author/new', (req, res) => {
   res.render('newAuthor');
});

app.post('/author/new', async (req, res) => {
   let sql = `INSERT INTO q_authors
              (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
   let params = [req.body.fName, req.body.lName, req.body.dob, req.body.dod || null, req.body.sex,
                 req.body.profession, req.body.country, req.body.portrait, req.body.biography];
   await pool.query(sql, params);
   res.render('newAuthor', { message: "Author added!" });
});

app.get('/authors', async (req, res) => {
   let sql = `SELECT *
              FROM q_authors
              ORDER BY lastName`;
   const [rows] = await pool.query(sql);
   res.render('authorList', { authors: rows });
});

app.get('/author/edit', async (req, res) => {
   let authorId = req.query.authorId;
   let sql = `SELECT *,
                 DATE_FORMAT(dob, '%Y-%m-%d') dobISO,
                 DATE_FORMAT(dod, '%Y-%m-%d') dodISO
              FROM q_authors
              WHERE authorId = ?`;
   const [rows] = await pool.query(sql, [authorId]);

   if (rows.length == 0) {
      return res.redirect('/authors');
   }
   res.render('editAuthor', { authorInfo: rows });
});

app.post('/author/edit', async (req, res) => {
   let sql = `UPDATE q_authors
              SET firstName = ?,
                  lastName = ?,
                  dob = ?,
                  dod = ?,
                  sex = ?,
                  profession = ?,
                  country = ?,
                  portrait = ?,
                  biography = ?
              WHERE authorId = ?`;
   let params = [req.body.fName, req.body.lName, req.body.dob, req.body.dod || null, req.body.sex,
                 req.body.profession, req.body.country, req.body.portrait, req.body.biography,
                 req.body.authorId];
   await pool.query(sql, params);
   res.redirect('/authors');
});

app.get('/author/delete', async (req, res) => {
   let authorId = req.query.authorId;
   // delete their quotes too so there aren't quotes left with no author
   await pool.query(`DELETE FROM q_quotes WHERE authorId = ?`, [authorId]);
   await pool.query(`DELETE FROM q_authors WHERE authorId = ?`, [authorId]);
   res.redirect('/authors');
});

// ===== Quotes =====

// the quote forms need the authors and categories for the dropdowns
async function getAuthors() {
   let sql = `SELECT authorId, firstName, lastName
              FROM q_authors
              ORDER BY lastName`;
   const [rows] = await pool.query(sql);
   return rows;
}

async function getCategories() {
   let sql = `SELECT DISTINCT category
              FROM q_quotes
              ORDER BY category`;
   const [rows] = await pool.query(sql);
   return rows;
}

app.get('/quote/new', async (req, res) => {
   let authors = await getAuthors();
   let categories = await getCategories();
   res.render('newQuote', { authors, categories });
});

app.post('/quote/new', async (req, res) => {
   let sql = `INSERT INTO q_quotes
              (quote, authorId, category, likes)
              VALUES (?, ?, ?, ?)`;
   let params = [req.body.quote, req.body.authorId, req.body.category, req.body.likes];
   await pool.query(sql, params);

   let authors = await getAuthors();
   let categories = await getCategories();
   res.render('newQuote', { authors, categories, message: "Quote added!" });
});

app.get('/quotes', async (req, res) => {
   let sql = `SELECT quoteId, quote, category, likes, firstName, lastName
              FROM q_quotes
              NATURAL JOIN q_authors
              ORDER BY lastName, quoteId`;
   const [rows] = await pool.query(sql);
   res.render('quoteList', { quotes: rows });
});

app.get('/quote/edit', async (req, res) => {
   let quoteId = req.query.quoteId;
   let sql = `SELECT *
              FROM q_quotes
              WHERE quoteId = ?`;
   const [rows] = await pool.query(sql, [quoteId]);

   if (rows.length == 0) {
      return res.redirect('/quotes');
   }
   let authors = await getAuthors();
   let categories = await getCategories();
   res.render('editQuote', { quoteInfo: rows, authors, categories });
});

app.post('/quote/edit', async (req, res) => {
   let sql = `UPDATE q_quotes
              SET quote = ?,
                  authorId = ?,
                  category = ?,
                  likes = ?
              WHERE quoteId = ?`;
   let params = [req.body.quote, req.body.authorId, req.body.category, req.body.likes, req.body.quoteId];
   await pool.query(sql, params);
   res.redirect('/quotes');
});

app.get('/quote/delete', async (req, res) => {
   let quoteId = req.query.quoteId;
   await pool.query(`DELETE FROM q_quotes WHERE quoteId = ?`, [quoteId]);
   res.redirect('/quotes');
});

app.get("/dbTest", async(req, res) => {
   try {
      const [rows] = await pool.query("SELECT CURDATE()");
      res.send(rows);
   } catch (err) {
      console.error("Database error:", err);
      res.status(500).send("Database error");
   }
});//dbTest

app.listen(3000, ()=>{
   console.log("Express server running")
});
