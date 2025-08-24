const express = require('express');
const ytdl = require('@distube/ytdl-core');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');

// إنشاء مجلد التنزيلات
if (!fs.existsSync(DOWNLOADS_DIR)) {
  fs.mkdirSync(DOWNLOADS_DIR);
}

app.use(express.static('public'));
app.use('/downloads', express.static(DOWNLOADS_DIR));
app.use(express.json());

// نقطة التحميل
app.post('/api/download', (req, res) => {
  const { url, type } = req.body;

  if (!url || !ytdl.validateURL(url)) {
    return res.status(400).json({ message: 'الرجاء إدخال رابط فيديو صحيح' });
  }

  try {
    const id = Date.now();
    let filename;
    let output;
    const streamOptions = {};

    if (type === 'audio') {
      filename = `audio-${id}.m4a`;
      output = path.join(DOWNLOADS_DIR, filename);
      streamOptions.filter = 'audioonly';
    } else {
      filename = `video-${id}.mp4`;
      output = path.join(DOWNLOADS_DIR, filename);
      streamOptions.filter = 'videoandaudio';
      streamOptions.quality = 'highest';
    }

    const downloadStream = ytdl(url, streamOptions);
    const writeStream = fs.createWriteStream(output);
    
    downloadStream.pipe(writeStream);

    writeStream.on('finish', () => {
      res.json({
        downloadUrl: `/downloads/${filename}`,
        filename: filename,
        message: 'تم التحميل بنجاح!'
      });
    });

    downloadStream.on('error', (error) => {
      console.error('خطأ في التحميل: - server.js:', error.message);
      res.status(500).json({
        message: 'فشل في التحميل. تأكد من الرابط.'
      });
    });

    writeStream.on('error', (error) => {
      console.error('خطأ في الكتابة: - server.js:', error.message);
      res.status(500).json({
        message: 'فشل في حفظ الملف.'
      });
    });

  } catch (error) {
    console.error('خطأ عام: - server.js:', error.message);
    res.status(500).json({
      message: 'فشل في التحميل. تأكد من الرابط.'
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ الخادم يعمل على http://localhost:${PORT}`);
});