import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import {GoogleAuth} from 'google-auth-library';

const app=express();
app.use(express.json({limit:'2mb'}));
app.use(express.static('public'));

const channelContext=await fs.readFile('./context-channel.md','utf8');
const skillsRoot='./youtube-agent-skill/youtube-agent-skill-main/skills';

app.post('/api/plan',async(req,res)=>{
  try{
    const {idea,format='Shorts',duration=45}=req.body||{};
    if(!idea?.trim()) return res.status(400).json({error:'اكتب فكرة الفيديو أولاً.'});
    if(!process.env.GEMINI_API_KEY) return res.status(503).json({error:'أضف GEMINI_API_KEY في ملف .env أولاً.'});
    const prompt=`أنت مخرج ومعد محتوى قناة ازرعها صح. التزم حرفياً بهوية القناة التالية ولا تخترع معلومات زراعية. إذا كانت المعلومة غير مؤكدة فضع تنبيهاً للمراجعة ولا تقدمها كحقيقة. أخرج JSON صالحاً فقط بالمفاتيح: title, hooks (مصفوفة 5), selected_hook, script, scenes (مصفوفة؛ لكل مشهد duration_seconds, narration, visual, image_prompt, video_prompt, on_screen_text, sound), thumbnail (text, visual_prompt), description, hashtags, fact_check_notes. كل النص المنطوق عامية مصرية بسيطة. كل مشهد مستقل بصرياً مع ثبات شخصية الأصيص الفخاري البرتقالي ذي العيون الكبيرة وأوراق النبات والقفازات البيضاء. اجعل المجموع قريباً من ${duration} ثانية. المقاس 9:16. لا تضف عناوين ترحيبية أو حشو.\\n\\nهوية القناة:\\n${channelContext}\\n\\nالنوع: ${format}\\nالفكرة: ${idea}`;
    const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key='+process.env.GEMINI_API_KEY,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:0.7}})
    });
    const data=await r.json();
    if(!r.ok) return res.status(502).json({error:data.error?.message||'فشل الاتصال بخدمة Gemini.'});
    const raw=data.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'{}';
    res.json(JSON.parse(raw));
  }catch(e){res.status(500).json({error:e.message||'حدث خطأ أثناء إعداد الفيديو.'});}
});

app.post('/api/veo',async(req,res)=>{
  try{
    const {prompt,aspectRatio='9:16',durationSeconds=8}=req.body||{};
    if(!prompt?.trim()) return res.status(400).json({error:'برومبت المشهد مطلوب.'});
    const {GOOGLE_CLOUD_PROJECT,GOOGLE_CLOUD_LOCATION='us-central1',GCS_OUTPUT_URI,VEO_MODEL='veo-3.1-fast-generate-001'}=process.env;
    if(!GOOGLE_CLOUD_PROJECT||!GCS_OUTPUT_URI) return res.status(503).json({error:'إنتاج الفيديو يحتاج إعداد مشروع Google Cloud ودلو Cloud Storage وحساب خدمة. راجع SETUP.md.'});
    const auth=new GoogleAuth({scopes:['https://www.googleapis.com/auth/cloud-platform']});
    const client=await auth.getClient();
    const url=`https://${GOOGLE_CLOUD_LOCATION}-aiplatform.googleapis.com/v1/projects/${GOOGLE_CLOUD_PROJECT}/locations/${GOOGLE_CLOUD_LOCATION}/publishers/google/models/${VEO_MODEL}:predictLongRunning`;
    const token=await client.getAccessToken();
    const r=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${token.token}`, 'Content-Type':'application/json'},body:JSON.stringify({instances:[{prompt}],parameters:{storageUri:GCS_OUTPUT_URI,sampleCount:1,aspectRatio,durationSeconds}})});
    const data=await r.json();
    if(!r.ok)return res.status(502).json({error:data.error?.message||'تعذر بدء توليد الفيديو.'});
    res.json({operationName:data.name||null,output:data,notice:'بدأ طلب Veo. متابعة العملية وتنزيل الناتج تُستكمل من Google Cloud operation وCloud Storage.'});
  }catch(e){res.status(500).json({error:e.message||'فشل طلب Veo.'});}
});

app.get('/api/health',(_,res)=>res.json({ok:true,project:'ازرعها صح'}));
const port=process.env.PORT||3000;
app.listen(port,()=>console.log(`Azreha Sah agent running on http://localhost:${port}`));
