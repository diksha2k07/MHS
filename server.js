// ✅ Import dependencies
import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const app = express();
const PORT = 3000;

// ✅ Middlewares
app.use(cors());
app.use(bodyParser.json());

// ✅ Serve static frontend files
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, "../frontend/public"))); 

// -------------------- LOGIN SYSTEM --------------------
const ALLOWED_DOMAIN = "college.edu"; // change to your college domain

// Predefined admin/staff accounts
const USERS = [
  { email: "admin@college.edu", password: "securepassword123", role: "creator" },
  { email: "staff1@college.edu", password: "staffpass", role: "staff" },
  { email: "institution@college.edu", password: "instpass", role: "institution" }
];

// Login API
app.post("/login", (req, res) => {
  const { role, email, nickname, password } = req.body;

  if (role === "student") {
    if (!email.endsWith("@" + ALLOWED_DOMAIN)) {
      return res.json({ success: false, message: "Invalid email. Use your college email only." });
    }
    if (!nickname) {
      return res.json({ success: false, message: "Please choose a nickname." });
    }
    return res.json({ success: true, redirect: "/service.html", email });
  }

  if (role === "admin") {
    const user = USERS.find(u => u.email === email && u.password === password);
    if (user) {
      return res.json({ success: true, redirect: "/service.html", email });
    } else {
      return res.json({ success: false, message: "Invalid admin/staff credentials." });
    }
  }

  return res.json({ success: false, message: "Invalid role." });
});

// -------------------- BOOKING SAVE --------------------
app.post("/save-booking", (req, res) => {
  try {
    const { counsellor, date, time, mode, email } = req.body;

    if (!counsellor || !date || !time || !mode || !email) {
      return res.status(400).json({ success: false, message: "Missing fields" });
    }

    const booking = {
      counsellor,
      date,
      time,
      mode,
      email,
      createdAt: new Date().toISOString()
    };

    const line = JSON.stringify(booking) + "\n";
    fs.appendFile("bookings.json", line, (err) => {
      if (err) {
        console.error("Failed to save booking", err);
        return res.status(500).json({ success: false, message: "Save error" });
      }
      console.log("✅ Booking saved:", booking);
      return res.json({ success: true, message: "Booking saved", booking });
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// -------------------- VIEW BOOKINGS --------------------
app.get("/bookings", (req, res) => {
  try {
    if (!fs.existsSync("bookings.json")) {
      return res.json([]);
    }
    const lines = fs.readFileSync("bookings.json", "utf-8")
      .split("\n")
      .filter(l => l.trim() !== "")
      .map(l => JSON.parse(l));
    res.json(lines);
  } catch (err) {
    console.error("Error reading bookings:", err);
    res.status(500).json({ success: false, message: "Failed to load bookings" });
  }
});

// -------------------- BOT BUDDY CHAT --------------------
const trainingData = [
  { keywords: ["stress", "exam", "pressure"], reply: "I hear you’re feeling stressed. Try breaking tasks into small parts and practicing deep breathing for 2 minutes." },
  { keywords: ["anxiety", "panic"], reply: "When anxiety builds up, grounding helps: name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste." },
  { keywords: ["motivation", "lazy", "procrastinate"], reply: "A trick to boost motivation is the 5-minute rule: tell yourself you’ll just work for 5 minutes. Often, you’ll keep going." },
  { keywords: ["focus", "concentrate"], reply: "If you’re losing focus, try the Pomodoro technique: 25 minutes of study, 5 minutes break." },
  { keywords: ["sleep", "insomnia"], reply: "Good sleep hygiene helps: avoid screens 1 hour before bed, keep your room cool and dark." },
  { keywords: ["sad", "lonely", "depressed"], reply: "I’m sorry you’re feeling this way. You’re not alone. Try journaling or reaching out to a supportive friend." },
  { keywords: ["hello", "hi"], reply: "Hello 👋 I’m Bot Buddy. How are you feeling today?" },
  { keywords: ["thank", "thanks"], reply: "You’re very welcome 🤖. I’m glad I could help!" }
];

// Chat API
app.post("/chat", (req, res) => {
  const userMessage = req.body.message?.toLowerCase() || "";
  let reply = "I’m here to listen 🤖. Can you tell me more about what’s on your mind?";

  for (let data of trainingData) {
    if (data.keywords.some(word => userMessage.includes(word))) {
      reply = data.reply;
      break;
    }
  }

  res.json({ reply });
});

// -------------------- TEST SAVE (Optional) --------------------
// If you want to save test results from text.html
app.post("/save-test", (req, res) => {
  try {
    const { email, score } = req.body;
    if (!email || score === undefined) {
      return res.status(400).json({ success: false, message: "Missing test data" });
    }
    const testResult = { email, score, createdAt: new Date().toISOString() };
    fs.appendFileSync("tests.json", JSON.stringify(testResult) + "\n");
    return res.json({ success: true, message: "Test result saved", testResult });
  } catch (err) {
    console.error("Error saving test:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// -------------------- START SERVER --------------------
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
