const express = require("express");
const path = require("node:path");
const app = express();
const notEmpty = require("./middleware/notEmpty");
const aiInsert = require("./middleware/AI_Insert");
const bcrypt = require("bcrypt");
const session = require("express-session");
process.loadEnvFile();

const HOST = process.env.HOST || "127.0.0.1";
const PORT = process.env.PORT || 3000;

const {
    loginLimiter,
    registerLimiter,
    aiUserLimiter,
    aiGlobalLimiter,
} = require("./middleware/rateLimit");

const {
    creatUser,
    deleteUser,
    updateUser,
    findUser,
} = require("./models/loginModels");

const {
    findAll,
    create,
    updateStatus,
    remove,
    status_statistic,
    company_statistic,
} = require("./models/applicationModels");

app.use(session({                              
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax" }
}));

app.use("/api", (req, res, next) => {          
    if (!req.session.userId) {
        return res.status(401).json({ error: "Please log in first" });
    }
    next();
});

app.use("/api/ai/insert",
    aiUserLimiter,
    aiGlobalLimiter,
    express.json({ limit: "10mb" })
);


app.use(express.json());


app.use(express.static(path.join(__dirname, "..", "public") , { index: "login.html" } ));


function checkFilled (req, res, next) {
    const { company, position, appliedDate, link, status } = req.body ?? {};

    if (!notEmpty(company) || !notEmpty(position) || !notEmpty(appliedDate)) {
        return res.status(400).json({ error: "Company,position and date applied can not be empty!" });
    }

    req.body.company = company.trim();
    req.body.position = position.trim();
    req.body.appliedDate = appliedDate.trim();
   
    req.body.link = notEmpty(link) ? link.trim() : null;

    req.body.status = notEmpty(status) ? status.trim() : undefined;

    next();
}

function checkStatus(req, res, next) {
    if (!notEmpty(req.body?.status)) {
        return res.status(400).json({ error: "Status can not be empty" });
    }
    next();
}

function checkAccount(req, res, next) {
    const { username, password } = req.body ?? {};

    if (!notEmpty(username) || !notEmpty(password)) {
        return res.status(400).json({ error: "Username and password can not be empty!" });
    }

    if (username.trim().length > 50 || password.length < 8 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ error: "Invalid username or password length" });
    }

    req.body.username = username.trim();

    next();
}

function checkLogin(req, res, next) {
    const { username, password } = req.body ?? {};

    if (!notEmpty(username) || !notEmpty(password)) {
        return res.status(400).json({ error: "Username and password can not be empty!" });
    }

    req.body.username = username.trim();

    next();
}

function addPercent(rows) {
    const total = rows.reduce((sum, row) => sum + row.count, 0);

    const items = rows.map((row) => ({
        ...row,
        percent: total === 0 ? 0 : Math.round((row.count / total) * 1000) / 10,
    }));

    return { total, items };
}

/*
async function imageToBody(req, res, next) {
    const { image } = req.body ?? {};

    if (!image) {
        return res.status(400).json({ error: "No image" });
    }

    req.body = await aiInsert(image);   
    next();                             
}
*/




//login
app.post("/login", loginLimiter , checkLogin, async (req, res, next) => {
    const { username, password } = req.body;

    const user = await findUser(username);
    const match = user && await bcrypt.compare(password, user.password_hash);

    if (!match) {
        return res.status(401).json({ error: "Wrong username or password" });
    }

    req.session.regenerate((err) => {
        if (err) {
            return next(err);
        }
        req.session.userId = user.id;
        req.session.username = user.username;
        req.session.role = user.role;
        res.status(200).json({ message: "Login successful" });
    });

    

});
//register
app.post("/register", registerLimiter , checkAccount, async (req, res) => {
    const { username, password } = req.body;
    const hash = await bcrypt.hash(password, 12);

    try {
        await creatUser(username, hash, "user");
    } catch (err) {
        if (err.code === "23505") {
            return res.status(409).json({ error: "Username already exists" });
        }
        throw err;
    }

    res.status(201).json({ message: "Registration successful" });
});
//change password

//Logout
app.post("/logout", (req,res) => {
    req.session.destroy((err) => {       
        if (err) {
            return next(err);            
        }
        res.clearCookie("connect.sid");  
        res.status(200).json({ message: "Logged out" });   
    });
});




//FindAll → findAll()
app.get("/api/applications", async (req, res) => {
    const applications = await findAll(req.session.userId);
    res.status(200).json(applications);
});

//Create → create()
app.post("/api/applications", checkFilled, async (req, res) => {
    const application = await create({...req.body , user_id: req.session.userId});
    res.status(201).json(application);
});

//AI 
app.post("/api/ai/insert", async (req, res) => {
    const { image } = req.body ?? {};

    if (!image) {
        return res.status(400).json({ error: "No image" });
    }

    const list = await aiInsert(image);
    res.status(200).json(list);   // give the list of applications back to front-end
});


//UpDateStatus → updateStatus()
app.patch("/api/applications/:id/status", checkStatus, async (req, res) => {
    const id = Number(req.params.id);
    const application = await updateStatus(id , req.body.status , req.session.userId);

    if (!application) {
        return res.status(404).json({ error: "No record" });
    }
    res.json(application);
});

//Remove → remove()
app.delete("/api/applications/:id", async (req, res) => {
    const id = Number(req.params.id);
    const deleted = await remove(id , req.session.userId);

    if (!deleted) {
        return res.status(404).json({ error: "No record" });
    }
    res.sendStatus(204);
});

//StatisticStatus → status_statistic()
app.get("/api/statistics/status", async (req, res) => {
    const rows = await status_statistic( req.session.userId );

    const allRows = [
        { status: "Offer", count: 0 },
        { status: "Interviewing", count: 0 },
        { status: "Applied", count: 0 },
        { status: "Rejected", count: 0 }
    ];
  
    for (let i = 0; i < allRows.length; i++) {
    const found = rows.find((row) => row.status === allRows[i].status);

    if (found) {
        allRows[i].count = found.count;
    }
}

    res.json(addPercent(allRows));
});

//StatisticCompany → company_statistic()
app.get("/api/statistics/company", async (req, res) => {
    const rows = await company_statistic(req.session.userId);
    res.json(addPercent(rows));
});

app.use((err, req, res, next) => {
    console.error(err);

  
    if (err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({
            error: "Wrong format",
        });
    }

    res.status(500).json({
        error: "Wrong database",
    });
});

app.listen(PORT, HOST , (err) => {
    if (err) {
        console.error(err);
        return;
    }

    console.log("Server is running on port ${PORT}");
});
