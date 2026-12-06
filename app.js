
// Load environment variables
require("dotenv").config();

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");

const session = require("express-session");
const MongoStore = require("connect-mongo");
const flash = require("connect-flash");

const passport = require("passport");
const LocalStrategy = require("passport-local");

const User = require("./models/user.js");
const Listing = require("./models/listing.js");

const listingRouter = require("./routes/listing.js");
const reviewsRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

const dbUrl = process.env.ATLASDB_URL;

// Validate environment variables
if (!dbUrl || !process.env.SECRET) {
    throw new Error("Missing ATLASDB_URL or SECRET environment variable");
}

// Trust Render's reverse proxy for secure cookies
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// Basic Express configuration
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "public")));

// Passport configuration
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Start server only after database connection
async function startServer() {
    try {
        async function startServer() {
    try {
        // TEMPORARY: find out which IP Render connects from
        try {
            const ip = await (await fetch("https://api.ipify.org")).text();
            console.log("Render outbound IP:", ip);
        } catch (e) {
            console.log("IP lookup failed:", e.message);
        }

        // Connect to MongoDB
        await mongoose.connect(dbUrl, { serverSelectionTimeoutMS: 10000 });
        // Connect to MongoDB
        await mongoose.connect(dbUrl);

        console.log("Connected to MongoDB Atlas");

        // Configure MongoDB session store
        const store = MongoStore.create({
            mongoUrl: dbUrl,
            crypto: {
                secret: process.env.SECRET,
            },
            touchAfter: 24 * 3600,
        });

        store.on("error", (err) => {
            console.error("MongoDB Session Store Error:", err.message);
        });

        const sessionOptions = {
            store,
            secret: process.env.SECRET,
            resave: false,
            saveUninitialized: true,
            cookie: {
                maxAge: 7 * 24 * 60 * 60 * 1000,
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
            },
        };

        app.use(session(sessionOptions));
        app.use(flash());

        app.use(passport.initialize());
        app.use(passport.session());

        // Flash messages and current user
        app.use((req, res, next) => {
            res.locals.success = req.flash("success");
            res.locals.error = req.flash("error");
            res.locals.currUser = req.user;
            next();
        });

        // Home route
        app.get("/", async (req, res, next) => {
            try {
                const allListings = await Listing.find({}).lean();
                res.render("./listings/index.ejs", { allListings });
            } catch (err) {
                next(err);
            }
        });

        // Application routes
        app.use("/listings", listingRouter);
        app.use("/listings/:id/reviews", reviewsRouter);
        app.use("/", userRouter);

        // Start listening
     // Start listening
        // Start listening
        const PORT = process.env.PORT || 4000;

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`WanderLust server listening on port ${PORT}`);
        });
    } catch (err) {
        console.error("Application startup failed:", err.message);
        if (err.reason?.servers) {
            for (const [host, s] of err.reason.servers) {
                console.error(host, "->", s.error?.message || "no error recorded");
            }
        }
        process.exit(1);
    }
}

startServer();
