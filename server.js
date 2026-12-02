
import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import { GoogleAuth } from 'google-auth-library';

const app = express();

app.use(express.json({ limit: '2mb' }));
app.use(express.static('public'));

const channelContext = await fs.readFile('./context-channel.md', 'utf8');

app.post('/api/plan', async (req, res) => {
  try {
    const {
      idea,
      style = 'تعليمي',
      format,
      duration = 60
    } = req.body || {};

    if (!idea?.trim()) {
      return res.status(400).json({
        error: 'اكتب فكرة الفيديو أولاً.'
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'مفتاح Gemini غير موجود في ملف .env.'
      });
    }

    const videoStyle = format || style;

    const prompt = `
أنت مخرج ومعد محتوى محترف لقناة يوتيوب اسمها "ازرعها صح".

التزم بهوية القناة:
- المحتوى متخصص في الزراعة المنزلية.
- الجمهور المصري.
- اللغة عامية مصرية بسيطة.
- المعلومات الزراعية يجب أن تكون دقيقة.
- لا تخترع معلومات أو جرعات تسميد.
- عند عدم التأكد اكتب تنبيهاً للمراجعة.
- حافظ على شخصية القصريّة: أصيص فخاري برتقالي بعيون كبيرة وأوراق خضراء وقفازات بيضاء.

هوية القناة:
${channelContext}

نوع الفيديو: ${videoStyle}
المدة المطلوبة: ${duration} ثانية
فكرة الفيديو: ${idea}

أنشئ خطة إنتاج احترافية وأخرج JSON صالحاً فقط بالمفاتيح التالية:
title,
hooks,
selected_hook,
script,
scenes,
thumbnail,
description,
hashtags,
fact_check_notes.

يجب أن تحتوي scenes على:
duration_seconds,
narration,
visual,
image_prompt,
video_prompt,
on_screen_text,
sound.

اجعل مجموع مدد المشاهد قريباً من المدة المطلوبة.
اجعل البرومبتات البصرية بالإنجليزية، والتعليق الصوتي بالعربية المصرية.
اجعل الفيديو عمودياً 9:16.
لا تضف أي كلام خارج JSON.
`;

    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' +
      process.env.GEMINI_API_KEY,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: data.error?.message || 'فشل الاتصال بخدمة Gemini.'
      });
    }

    const raw = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || '')
      .join('');

    if (!raw) {
      throw new Error('لم يرجع Gemini نتيجة صالحة.');
    }

    const result = JSON.parse(raw);

    return res.json({
      plan: JSON.stringify(result, null, 2)
    });

  } catch (error) {
    console.error('Plan error:', error);

    return res.status(500).json({
      error: error.message || 'حدث خطأ أثناء إنشاء خطة الفيديو.'
    });
  }
});

app.post('/api/veo', async (req, res) => {
  try {
    const {
      prompt,
      aspectRatio = '9:16',
      durationSeconds = 8
    } = req.body || {};

    if (!prompt?.trim()) {
      return res.status(400).json({
        error: 'برومبت المشهد مطلوب.'
      });
    }

    const {
      GOOGLE_CLOUD_PROJECT,
      GOOGLE_CLOUD_LOCATION = 'us-central1',
      GCS_OUTPUT_URI,
      VEO_MODEL = 'veo-3.1-fast-generate-001'
    } = process.env;

    if (!GOOGLE_CLOUD_PROJECT || !GCS_OUTPUT_URI) {
      return res.status(503).json({
        error: 'إنتاج الفيديو يحتاج إعداد Google Cloud وCloud Storage.'
      });
    }

    const auth = new GoogleAuth({
      scopes: [
        'https://www.googleapis.com/auth/cloud-platform'
      ]
    });

    const client = await auth.getClient();
    const token = await client.getAccessToken();

    const url =
      `https://${GOOGLE_CLOUD_LOCATION}-aiplatform.googleapis.com/v1/projects/${GOOGLE_CLOUD_PROJECT}/locations/${GOOGLE_CLOUD_LOCATION}/publishers/google/models/${VEO_MODEL}:predictLongRunning`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: {
          storageUri: GCS_OUTPUT_URI,
          sampleCount: 1,
          aspectRatio,
          durationSeconds
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: data.error?.message || 'تعذر بدء توليد الفيديو.'
      });
    }

    return res.json({
      operationName: data.name || null,
      output: data,
      notice: 'تم إرسال طلب توليد الفيديو إلى Veo.'
    });

  } catch (error) {
    console.error('Veo error:', error);

    return res.status(500).json({
      error: error.message || 'فشل طلب توليد الفيديو.'
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    project: 'ازرعها صح'
  });
});

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Azreha Sah agent running on port ${port}`);
});
