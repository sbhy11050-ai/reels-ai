function generate() {
  const idea = document.getElementById("idea").value;
  const style = document.getElementById("style").value;
  const duration = document.getElementById("duration").value;

  const result = `
🎯 SCRIPT
فيديو ${style} مدته ${duration} ثواني
الفكرة: ${idea}

🎬 SCENES
1) تمهيد بصري هادئ
2) المشهد الرئيسي
3) نهاية مؤثرة

🖼 IMAGE PROMPT
Ultra cinematic, vertical 9:16, dramatic lighting

🎥 VIDEO PROMPT
Smooth camera motion, slow zoom, cinematic

🎙 VOICE
Arabic Egyptian male voice, calm and emotional
`;

  document.getElementById("output").textContent = result;
}