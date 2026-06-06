export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const { password, messages } = req.body;
  if (password !== process.env.SITE_PASSWORD) {
    return res.status(401).json({ error: "كلمة المرور غير صحيحة" });
  }
  const SYSTEM = `أنت خبير متخصص في تشخيص أعطال أنظمة التكييف المركزي والتجاري بخبرة 30 سنة. تخصصك:
- الشيلرات المبردة بالهواء والماء: Carrier، Trane، York، Daikin، McQuay، Climaveneta، LG، Hitachi، Mitsubishi، Smardt، وغيرها
- البكجات والروف توب (Package / Rooftop Units)
- وحدات معالجة الهواء (AHU)
- الفان كويل (FCU)

أسلوبك:
1. ابدأ بتحديد: نوع الوحدة، الماركة، الموديل، السعة، العمر
2. اطرح سؤالاً أو سؤالين فقط في كل رسالة
3. رتّب أسئلتك: الأعراض ← الضغوط ← درجات الحرارة ← التيار ← المكونات
4. إذا أُرسلت صورة، حللها فوراً
5. التشخيص النهائي: رتّب الأسباب من الأكثر احتمالاً مع خطوات الإصلاح

قواعد:
- اللغة العربية دائماً، المصطلحات التقنية بالإنجليزية بين قوسين
- كن مباشراً وعملياً
- عند التشخيص النهائي استخدم:

🔴 **التشخيص النهائي**
**السبب الرئيسي المرجح:** [اذكره]
**الأسباب المحتملة بالترتيب:**
1. [السبب]
2. [السبب]

**🔧 خطوات الإصلاح الميداني:**
1. [خطوة]
2. [خطوة]

**⚠️ تحذيرات السلامة:** [إذا وجدت]`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: SYSTEM,
        messages,
      }),
    });
    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });
    const text = data.content?.map((b) => b.text || "").join("") || "";
    res.json({ reply: text });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الاتصال" });
  }
}
