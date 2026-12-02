async function generate() {
  const idea = document.getElementById("idea").value.trim();
  const style = document.getElementById("style").value;
  const duration = document.getElementById("duration").value;
  const output = document.getElementById("output");
  const button = document.getElementById("generateBtn");

  if (!idea) {
    output.textContent = "من فضلك اكتب فكرة الفيديو أولاً.";
    return;
  }

  button.disabled = true;
  button.textContent = "جاري إنشاء خطة الفيديو...";
  output.textContent = "جاري الاتصال بالذكاء الاصطناعي...";

  try {
    const response = await fetch("/api/plan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        idea,
        style,
        duration,
        channel: "ازرعها صح",
        language: "Egyptian Arabic"
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "حدث خطأ أثناء إنشاء الخطة.");
    }

    output.textContent =
      data.plan || data.result || JSON.stringify(data, null, 2);

  } catch (error) {
    output.textContent = "تعذر إنشاء الخطة:\n" + error.message;
  } finally {
    button.disabled = false;
    button.textContent = "إنشاء خطة الفيديو";
  }
}
