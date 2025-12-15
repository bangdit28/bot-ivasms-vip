const axios = require('axios');
const cheerio = require('cheerio');
const http = require('http');

// ================= CONFIGURATION =================

// 1. 🔥 PASTE URL FIREBASE LO DISINI 🔥
const FIREBASE_URL = "https://vipotpsystem-default-rtdb.asia-southeast1.firebasedatabase.app/"; 

// 2. 🔥 PASTE COOKIE LENGKAP DARI IVASMS DISINI 🔥
const IVA_COOKIE = "_ga=GA1.2.1458570497.1760369509; _fbp=fb.1.1760369509119.173485893667953723; _gid=GA1.2.1877817827.1765735526; cf_clearance=YUiOuNmuJrAoiKkAgUagOOPrAjt9f8fEdH.dwGQW_uI-1765777502-1.2.1.1-Y2usrHAMsHhf0_d0gpw5m6k0EvSTc8K_BKwYwnx6GePbGqYI8GM84M4cW9bpvPUfHRFFyNSyYvwvLe9bJ.NY.wRHAIVrS6KhOw5qs69MD4rQ1p5mCid8QqHD68H9HE9s_6q_V0eM7OSjFtqZyfl7goLCHdWMiD1MxDl3lwLE7I_ACAh7JnEDoSnh6xlaX3AvPK3KIgCEwBoGWgGIr94dmz8jb3SxdipKf6FLYnbpl7A; XSRF-TOKEN=eyJpdiI6IlBZenVreTNuNEtyVzd1aSt5Lzdzc3c9PSIsInZhbHVlIjoiazB2YjNsUFVEY0N1TzZPd0VRYU5SSFlHZTlGTEZSRFExbVcvTDZJckxObCt6aUlnb01TSHZQQ3pUZ2pEWkdwN2hTVzk3SlM5TWFQbHZOS0lZUGI4bDE0UWJrY3M3SmtzRkQ3VCtURjFXK0Q1VmgzN2xGTlZFcmlOemI5NGtZZTEiLCJtYWMiOiJlNjY1ZTI1MWY0NWY1NWI0ZDk4NThmYjkyYzIxNmI1MGVlZDRmZjU5ZThjMGMyYmQ2MDczNzE5OThmNTJiOTM4IiwidGFnIjoiIn0%3D; ivas_sms_session=eyJpdiI6ImlSYVpWZkJUUm9aMElHeS9QTmNoNlE9PSIsInZhbHVlIjoiWUZhd1NIajNqbEp2VW9QTXczc3N3clF6Tm5PMUlnbCtpQVNLN0w3SHFTWkRwM3h5WnVBN2tSYjJROHNJMWpBTWFTTmtzd2JHMFluTnVpM3E2VU5wTlIrY1FrOHlEWmY1THgxQ1RxYVJaN0RWL0hvQi81VHdmMEhGN0wxcVpTWHciLCJtYWMiOiJlMGVlMDk0ZDJhZjcyY2JiZTJiNzkwNzdhNzNhNzdjM2ZkOTZjOWFmZGVlNzA5MGM1Njc2NzZmZjY0NjdiM2Q0IiwidGFnIjoiIn0%3D
";

// =============================================

const IVA_URL = "https://www.ivasms.com/portal/live/my_sms";
let lastSentOTP = "";

async function sendToFirebase(number, otp, msg) {
    try {
        const url = `${FIREBASE_URL}stock/${number}.json`;
        
        // Cek apakah nomor ada di stok
        const check = await axios.get(url);
        
        if (check.data) {
            await axios.patch(url, {
                otp: otp,
                full_msg: msg,
                last_update: Date.now(),
                status: 'DONE', 
                otp_pushed: false
            });
            console.log(`✅ SUKSES KIRIM: ${otp} -> ${number}`);
        } else {
            console.log(`⚠️ Skip: Nomor ${number} tidak ada di database.`);
        }
    } catch (error) {
        console.error("🔥 FIREBASE ERROR:", error.message);
    }
}

async function checkIvaSMS() {
    try {
        const response = await axios.get(IVA_URL, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Cookie': IVA_COOKIE
            }
        });

        if (response.data.includes("Login") || response.data.includes("Sign in")) {
            console.log("❌ COOKIE MATI! Update cookie di index.js");
            return;
        }

        const $ = cheerio.load(response.data);
        const rows = $('tr');

        rows.each((i, el) => {
            const text = $(el).text();
            
            if (text.includes("Facebook") || text.includes("FB") || text.includes("Meta") || text.includes("kode") || text.includes("code")) {
                const numMatch = text.match(/\d{9,15}/);
                
                let otpMatch = text.match(/(\d{5,8})\s+(?:adalah|is|merupakan)/i);
                if(!otpMatch) otpMatch = text.match(/(?:FB-|Facebook\s+)(\d{5,8})/i);
                if(!otpMatch) otpMatch = text.match(/\b\d{5,6}\b/);

                if (numMatch && otpMatch) {
                    const number = numMatch[0];
                    const otp = otpMatch[1] || otpMatch[0];
                    let fullMsg = text.replace(/\s+/g, ' ').trim(); 

                    if (lastSentOTP !== otp + number) {
                        lastSentOTP = otp + number;
                        console.log(`📩 OTP DETECTED: ${otp} (Num: ${number})`);
                        sendToFirebase(number, otp, fullMsg);
                    }
                }
            }
        });

    } catch (error) {
        console.error("❌ ERROR KONEKSI:", error.message);
    }
}

// Loop tiap 2 detik
setInterval(checkIvaSMS, 2000);
console.log("🚀 BOT STARTING...");

// Web Server Dummy biar Replit gak mati
http.createServer((req, res) => {
    res.writeHead(200);
    res.end('BOT IS RUNNING');
}).listen(8080);
