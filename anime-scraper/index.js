const puppeteer = require('puppeteer');
const express = require('express');
const app = express();

app.get('/extract', async (req, res) => {
    const embedUrl = req.query.url;
    if (!embedUrl) return res.status(400).send('URL is required');

    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();
        let directLink = "";

        // أهم حتة: مراقبة طلبات الشبكة (Sniffing)
        await page.setRequestInterception(true);
        page.on('request', request => {
            const url = request.url();
            // بندور على اللينك اللي شايل الفيديو الفعلي
            if (url.includes('.m3u8') || url.includes('.mp4') || url.includes('master.txt')) {
                directLink = url;
            }
            request.continue();
        });

        // بنخلي السيرفر يفتح الرابط ويصبر عليه شوية لحد ما الفيديو يحمل
        await page.goto(embedUrl, { waitUntil: 'networkidle2', timeout: 30000 });
        
        // لو الموقع محتاج دوسة Play عشان يولد اللينك (أحياناً بنحتاجها)
        const playButton = await page.$('div.play-button'); 
        if (playButton) await playButton.click();

        await new Promise(r => setTimeout(r, 2000)); // صبر ثنيتين للتأكيد

        await browser.close();
        res.json({ "videoUrl": directLink });

    } catch (e) {
        await browser.close();
        res.status(500).json({ "error": e.message });
    }
});

app.listen(process.env.PORT || 3000, () => console.log('Scraper is running!'));