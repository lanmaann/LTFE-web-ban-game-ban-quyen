import http from "node:http";

const PORT = Number(process.env.MAIL_SERVER_PORT || 3002);
const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const SMTP_FROM = process.env.SMTP_FROM || `ATA GAME <${SMTP_USER || "cskh@atagames.vn"}>`;

let nodemailer;
try {
    nodemailer = (await import("nodemailer")).default;
} catch {
    console.error("Thiếu thư viện nodemailer. Hãy chạy: npm install nodemailer");
    process.exit(1);
}

if (!SMTP_USER || !SMTP_PASS) {
    console.error("Thiếu SMTP_USER hoặc SMTP_PASS (Gmail App Password).");
    process.exit(1);
}

const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
    },
});

const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
    }

    if (req.method === "POST" && req.url === "/api/send-email") {
        let rawBody = "";
        req.on("data", (chunk) => {
            rawBody += chunk;
        });
        req.on("end", async () => {
            try {
                const { to, subject, text, html } = JSON.parse(rawBody || "{}");
                if (!to || !subject || (!text && !html)) {
                    res.writeHead(400, { "Content-Type": "application/json" });
                    res.end(JSON.stringify({ error: "Missing to, subject, or body" }));
                    return;
                }

                const info = await transporter.sendMail({
                    from: SMTP_FROM,
                    to,
                    subject,
                    text,
                    html,
                });

                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ ok: true, messageId: info.messageId }));
            } catch (err) {
                res.writeHead(500, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ error: err instanceof Error ? err.message : "Send failed" }));
            }
        });
        return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, () => {
    console.log(`ATA Mail Server đang chạy tại http://localhost:${PORT}/api/send-email`);
});
